"""Read-only CI: resolve the release request, build its exact commit and run actual Zotero."""
import hashlib, json, os, re, subprocess, sys, tarfile, tempfile
from pathlib import Path
from native import digest

def required(value, message):
    if not value:raise ValueError(message)
repo=Path.cwd(); request=repo/'.github/theme-release.json'; c=json.loads(request.read_text())
required(re.fullmatch('[0-9a-f]{40}',c['source']),'Invalid commit')
required(re.fullmatch(r'[0-9]+(\.[0-9]+){1,3}',c['version']),'Invalid extension version')
required(re.fullmatch('[0-9a-f]{64}',c['asset_sha256']),'Invalid package digest')
required(c['hosts'] and len(c['hosts'])<=12 and c['feature_host'] in c['hosts'],'Invalid native matrix')
required(all(re.fullmatch(r'[0-9]+(\.[0-9]+){1,3}',v) and re.fullmatch('[0-9a-f]{64}',h) for v,h in c['hosts'].items()),'Invalid native matrix pin')
root=Path(os.environ['RUNNER_TEMP'])/'theme-release';root.mkdir()
source=root/'source'
subprocess.run(['git','merge-base','--is-ancestor',c['source'],'HEAD'],check=True)
subprocess.run(['git','worktree','add','--detach',str(source),c['source']],check=True)
for path in ['manifest.json','bootstrap.js','build.ps1','icons/sun.svg','icons/moon.svg','icons/auto.svg','LICENSE']:
    required((repo/path).read_bytes()==(source/path).read_bytes(),'Request is stale for '+path)
m=json.loads((source/'manifest.json').read_text())
required(m['version']==c['version'] and m['applications']['zotero']['id']=='theme-toggle@septyagu.local','Wrong release manifest')
subprocess.run(['pwsh','-NoProfile','-NonInteractive','-File',str(source/'build.ps1')],check=True)
xpi=source/'dist'/('zotero-theme-toggle-'+c['version']+'.xpi')
required(digest(xpi)==c['asset_sha256'],'Build SHA is different from the approved candidate')
reports=repo/'ci-reports';reports.mkdir()
for ver,expected in c['hosts'].items():
    with tempfile.TemporaryDirectory(dir=root,prefix='host-') as tmp:
        p=Path(tmp);archive=p/'zotero.tar'
        url='https://www.zotero.org/download/client/dl?channel=release&platform=linux-x86_64&version='+ver
        subprocess.run(['curl','--fail','--silent','--show-error','--location','--proto','=https','--proto-redir','=https','--max-time','300','--retry','2',url,'-o',str(archive)],check=True)
        required(digest(archive)==expected, 'Official host archive digest mismatch for '+ver)
        with tarfile.open(archive) as tar:tar.extractall(p,filter='data')
        subprocess.run([sys.executable,str(repo/'tools/release/native.py'),str(source),str(p/'Zotero_linux-x86_64'),str(xpi),str(request),ver,str(reports/('native-'+ver+'.json'))],check=True)
dest=repo/'ci-dist';dest.mkdir();(dest/xpi.name).write_bytes(xpi.read_bytes())
with open(os.environ['GITHUB_OUTPUT'],'a') as f:f.write('publish='+('true' if c['publish'] is True else 'false')+'\n')
print('Read-only preflight passed for',c['source'],c['asset_sha256'])
