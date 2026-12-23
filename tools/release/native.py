"""Run on Linux against genuine Zotero, a disposable library, and the exact release XPI."""
import hashlib, json, os, pathlib, signal, socket, subprocess, sys, tempfile, time
from pathlib import Path

def digest(p):
    return hashlib.file_digest(p.open('rb'),'sha256').hexdigest()

def pdf(p):
    parts=[b'<< /Type /Catalog /Pages 2 0 R >>',b'<< /Type /Pages /Kids [3 0 R] /Count 1 >>',b'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 300] /Resources << >> /Contents 4 0 R >>',b'<< /Length 4 >>\nstream\nq Q\nendstream']
    data=b'%PDF-1.4\n'; offsets=[0]
    for i,part in enumerate(parts,1):
        offsets.append(len(data));data+=f'{i} 0 obj\n'.encode()+part+b'\nendobj\n'
    off=len(data);data+=f'xref\n0 {len(offsets)}\n0000000000 65535 f \n'.encode()+b''.join(f'{x:010} 00000 n \n'.encode() for x in offsets[1:])+f'trailer\n<< /Size {len(offsets)} /Root 1 0 R >>\nstartxref\n{off}\n%%EOF\n'.encode();p.write_bytes(data)

def trial(source,rt,xpi,profile,scenario,locale,version):
    tests=Path(__file__).resolve().parent
    for name in ('prof','db','tmp','home','cache','runtime'): (profile/name).mkdir(parents=True,mode=0o700,exist_ok=True)
    res=profile/(scenario+'.json')
    if res.exists(): raise RuntimeError('Not a new run')
    pdf(profile/'example.pdf')
    with socket.socket() as sk: sk.bind(('127.0.0.1',0));port=sk.getsockname()[1]
    prefs={'extensions.zotero.dataDir':str(profile/'db'),'extensions.zotero.useDataDir':True,'extensions.zotero.firstRun2':False,'extensions.zotero.sync.autoSync':False,'extensions.zotero.firstRunGuidance':False,'extensions.update.enabled':False,'extensions.zotero.repository.autoUpdate':False,'app.update.auto':False,'app.update.enabled':False,'intl.locale.requested':locale,'themeToggle.integrationProfile':True,'themeToggle.integrationResult':str(res),'themeToggle.integrationXPI':str(xpi),'themeToggle.integrationPDF':str(profile/'example.pdf'),'devtools.debugger.remote-enabled':True,'devtools.debugger.chrome-enabled':True,'devtools.debugger.prompt-connection':False,'devtools.debugger.force-local':True,'devtools.debugger.remote-port':port}
    (profile/'prof'/'user.js').write_text(''.join('user_pref(%s,%s);\n'%(json.dumps(k),json.dumps(v)) for k,v in prefs.items()))
    env=dict(os.environ,TMPDIR=str(profile/'tmp'),HOME=str(profile/'home'),XDG_CONFIG_HOME=str(profile/'home'/'config'),XDG_CACHE_HOME=str(profile/'cache'),XDG_RUNTIME_DIR=str(profile/'runtime'),MOZ_HEADLESS='1',MOZ_CRASHREPORTER_DISABLE='1',GSETTINGS_BACKEND='memory')
    drv=source/'tests'/'integration-bootstrap.js' if scenario=='functional' else tests/(scenario+'.js')
    with (profile/(scenario+'.log')).open('w') as log:
        app=subprocess.Popen([str(rt/'zotero'),'-no-remote','-profile',str(profile/'prof'),'-chrome','chrome://zotero/content/zoteroPane.xhtml','-ZoteroSkipBundledFiles','-debugger'],stdout=log,stderr=log,env=env,start_new_session=True)
        try:
            for _ in range(240):
                if app.poll() is not None: raise RuntimeError('Zotero stopped')
                if any(':'+format(port,'04X')+' ' in row and ' 0A ' in row for p in ('/proc/net/tcp','/proc/net/tcp6') for row in Path(p).read_text().splitlines()): break
                time.sleep(.25)
            else:raise RuntimeError('Loopback test driver unavailable')
            runner=subprocess.run(['node',str(source/'tests'/'debugger-driver.cjs'),str(port),str(drv)],timeout=35,capture_output=True,text=True)
            for _ in range(280):
                if res.is_file():break
                if app.poll() is not None:break
                time.sleep(.25)
            if not res.is_file():raise RuntimeError(f'{scenario} produced no independent result: {runner.stderr[-240:]}')
            r=json.loads(res.read_text())
            if scenario=='functional': passed=r.get('passed') is True and len(r['checks'])==29 and r.get('version')==version
            elif scenario=='features': passed=r.get('pass') is True and len(r['checks'])==14 and r.get('locale')==locale and r.get('version')==version
            else: passed=r.get('pass') is True and r.get('realApp')==version
            if not passed:raise RuntimeError(json.dumps(r,ensure_ascii=False))
            return r
        finally:
            try:app.wait(timeout=5)
            except subprocess.TimeoutExpired:
                os.killpg(app.pid,signal.SIGTERM)
                try:app.wait(timeout=8)
                except subprocess.TimeoutExpired:os.killpg(app.pid,signal.SIGKILL);app.wait()

if __name__=='__main__':
    source,rt,xpi,plan,ver,report=sys.argv[1:]
    source,rt,xpi,plan,report=map(lambda v:Path(v).resolve(),[source,rt,xpi,plan,report])
    cfg=json.loads(plan.read_text())
    appini=(rt/'app/application.ini').read_text()
    if ('Version='+ver+'\n') not in appini or digest(xpi)!=cfg['asset_sha256']:raise ValueError('wrong Zotero or XPI')
    results={}
    with tempfile.TemporaryDirectory(prefix='theme-native-') as tmp:
        base=Path(tmp)
        results['functional']=trial(source,rt,xpi,base/'base','functional','en-US',ver)
        if ver==cfg['feature_host']:
            for loc in ('en-US','zh-CN'):
                results[loc]=trial(source,rt,xpi,base/loc,'features',loc,ver)
            results['restart']=trial(source,rt,xpi,base/'en-US','restart','en-US',ver)
            if results['restart']['bootVersion']!=cfg['version']:raise ValueError('wrong persisted package')
    report.write_text(json.dumps(results,indent=2,ensure_ascii=False)+'\n')
    print(f'{ver}: genuine Zotero checks passed; report {report.name}')
