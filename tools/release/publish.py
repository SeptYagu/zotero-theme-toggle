"""Idempotent GitHub Release + two-phase Zotero update feed, only for this repository."""
import base64, hashlib, json, os, re, time, urllib.error, urllib.parse, urllib.request
from pathlib import Path
REPO='SeptYagu/zotero-theme-toggle'
ID='theme-toggle@septyagu.local'
API='https://api.github.com/repos/'+REPO
PUBLIC='https://github.com/'+REPO
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args):return None

def expect(value,message):
    if not value:raise RuntimeError(message)
def api(path,method='GET',data=None,missing=False,upload=False):
    prefix=('https://uploads.github.com/repos/'+REPO) if upload else API
    expect(path.startswith('/') and not path.startswith('//'),'invalid relative API path')
    payload=data if isinstance(data,bytes) else json.dumps(data).encode() if data is not None else None
    req=urllib.request.Request(prefix+path,data=payload,method=method,headers={'User-Agent':'verified-zotero-theme-release','Accept':'application/vnd.github+json','Authorization':'Bearer '+os.environ['THEME_RELEASE_TOKEN'],'X-GitHub-Api-Version':'2022-11-28','Content-Type':'application/octet-stream' if upload else 'application/json'})
    try:
        with urllib.request.build_opener(NoRedirect()).open(req,timeout=40) as response:return json.load(response)
    except urllib.error.HTTPError as e:
        if missing and e.code==404:return None
        raise RuntimeError(f'GitHub API {method} {path}: HTTP {e.code}') from e
def hashbytes(data):return hashlib.sha256(data).hexdigest()
def content(path,ref='main'):
    meta=api('/contents/'+path+'?ref='+ref)
    return meta,json.loads(base64.b64decode(meta['content']))
def five(fn):
    err=None
    for i in range(7):
        try:return fn()
        except Exception as e:err=e;time.sleep(min(2**i,12))
    raise err

def main():
    expect(os.environ.get('GITHUB_REPOSITORY')==REPO and os.environ.get('GITHUB_REF')=='refs/heads/main','Unexpected repo or ref')
    plan=json.loads(Path('.github/theme-release.json').read_text());expect(plan.get('publish') is True,'Dry-run plan')
    ver,prev,sha,want=(plan[k] for k in ('version','previous','source','asset_sha256'))
    expect(re.fullmatch(r'[0-9]+(\.[0-9]+){1,3}',ver) and re.fullmatch(r'[0-9]+(\.[0-9]+){1,3}',prev),'invalid version')
    expect(tuple(map(int,ver.split('.')))>tuple(map(int,prev.split('.'))),'not a version advance')
    expect(re.fullmatch('[0-9a-f]{40}',sha) and re.fullmatch('[0-9a-f]{64}',want),'invalid digest')
    tag='v'+ver;asset='zotero-theme-toggle-'+ver+'.xpi';file=Path('ci-dist')/asset
    expect(len(list(Path('ci-dist').iterdir()))==1 and not file.is_symlink(),'unexpected release files')
    data=file.read_bytes();expect(len(data)>0 and hashbytes(data)==want,'tested artifact differs')
    url=f'{PUBLIC}/releases/download/{tag}/{asset}'
    def live():
        _,lp=content('.github/theme-release.json');expect(lp==plan,'Request superseded; no release change')
        _,m=content('manifest.json',sha);_,now=content('manifest.json')
        expect(m==now and m['version']==ver and m['applications']['zotero']['id']==ID,'Manifest changed')
        for basename in ('bootstrap.js','icons/sun.svg','icons/moon.svg','icons/auto.svg','LICENSE','build.ps1'):
            forref='/contents/'+basename+'?ref='
            expect(api(forref+'main')['sha']==api(forref+sha)['sha'],'Source package no longer matches main: '+basename)
        return m['applications']['zotero']
    z=live()
    _,initial=content('updates.json')
    initial=initial['addons'][ID]['updates'];expect(len(initial)==1,'Unexpected feed')
    expect((initial[0]['version'],initial[0]['update_hash']) in ((prev,'sha256:'+plan['previous_sha256']),(ver,'sha256:'+want)),'Unexpected existing feed; do not publish or retag')
    def tagcheck(allow_missing):
        ref=api('/git/ref/tags/'+tag,missing=True)
        if ref is None:
            expect(allow_missing,'Release tag missing');return
        obj=ref['object']
        for _ in range(5):
            if obj['type']!='tag':break
            obj=api('/git/tags/'+obj['sha'])['object']
        expect(obj['type']=='commit' and obj['sha']==sha,'Existing tag points elsewhere; refusing to overwrite')
    tagcheck(True)
    rel=api('/releases/tags/'+tag,missing=True)
    if not rel:
        drafts=[r for r in api('/releases?per_page=100') if r['draft'] and r['tag_name']==tag];expect(len(drafts)<=1,'Duplicate draft');rel=drafts[0] if drafts else None
    if rel:
        expect(not rel['prerelease'] and rel['tag_name']==tag,'Unexpected existing release')
        if rel['draft']:expect(rel['target_commitish']==sha,'Draft target differs')
        else:tagcheck(False)
    else:
        notes=f'Zotero {z["strict_min_version"]}–{z["strict_max_version"]}. Installation, native toolbar switching and lifecycle checks passed in real Zotero on Linux. See [version-specific verification](https://github.com/{REPO}/blob/{sha}/tests/verification-{ver}.json).\n\nSHA-256: `{want}`'
        rel=api('/releases','POST',{'tag_name':tag,'target_commitish':sha,'name':'Zotero Theme Toggle '+ver,'body':notes,'draft':True,'prerelease':False})
    rid=rel['id']; all_assets=api(f'/releases/{rid}/assets?per_page=100');expect(not rel['draft'] or all(a['name']==asset for a in all_assets),'Unrecognized draft assets');items=[a for a in all_assets if a['name']==asset];expect(len(items)<=1,'Duplicate release assets')
    if items:entry=items[0]
    else:
        expect(rel['draft'],'Published release missing expected asset; do not modify unexpectedly')
        entry=api(f'/releases/{rid}/assets?name='+urllib.parse.quote(asset),'POST',data,upload=True)
    expect(entry.get('state')=='uploaded' and entry.get('size')==len(data) and entry.get('digest')=='sha256:'+want,'Uploaded asset does not match expected digest/size')
    if rel['draft']:api(f'/releases/{rid}','PATCH',{'draft':False,'make_latest':'true'})
    tagcheck(False)
    def verify_asset():
        now=api('/releases/tags/'+tag)
        expect(not now['draft'] and not now['prerelease'],'Release is not public')
        with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'theme-public-release-check'}),timeout=50) as res:
            expect(hashbytes(res.read(len(data)+1))==want,'Anonymous release download SHA mismatch')
    five(verify_asset); live()
    info,feed=content('updates.json');updates=feed['addons'][ID]['updates'];expect(len(updates)==1,'Unexpected feed layout; preserve unchanged')
    new={'version':ver,'update_link':url,'update_hash':'sha256:'+want,'applications':{'zotero':{'strict_min_version':z['strict_min_version'],'strict_max_version':z['strict_max_version']}}}
    if updates[0]!=new:
        old=updates[0]
        expect(old['version']==prev and old['update_hash']=='sha256:'+plan['previous_sha256'],'Feed changed; no overwrite')
        feed['addons'][ID]['updates']=[new]
        api('/contents/updates.json','PUT',{'branch':'main','sha':info['sha'],'message':'Publish the verified v'+ver+' Zotero update feed','content':base64.b64encode((json.dumps(feed,indent=2,ensure_ascii=False)+'\n').encode()).decode()})
    def verify_feed():
        _,got=content('updates.json');expect(got['addons'][ID]['updates']==[new],'Feed readback differs')
        raw='https://raw.githubusercontent.com/'+REPO+'/main/updates.json?verify='+str(int(time.time()))
        with urllib.request.urlopen(raw,timeout=30) as res:expect(json.load(res)['addons'][ID]['updates']==[new],'Anonymous feed differs')
    five(verify_feed);print('Verified public release, XPI SHA-256 and feed:',url,want)
if __name__=='__main__':main()
