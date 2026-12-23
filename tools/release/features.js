const ID="theme-toggle@septyagu.local", B="septyagu-theme-toggle-button", P="browser.theme.toolbar-theme";
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const item=w=>w?.document?.getElementById(B);
async function until(f,t=9000){for(let i=0;i<t/100;i++){let v;try{v=await f()}catch{} if(v)return v;await wait(100);}throw Error("timed out");}
const result={checks:[],observations:{}};
function ok(n,c){if(!c)throw Error(n);result.checks.push({n,pass:true});}
async function stage(n,f){try{await f();}catch(e){result.checks.push({n,pass:false,error:String(e),stack:e.stack?.split('\n').slice(0,4)});}}
function startup(){if(Services.prefs.getBoolPref('themeToggle.integrationProfile',false))Zotero.uiReadyPromise.then(main);}
async function main(){
 let first=Zotero.getMainWindows()[0],second,addon,reader;
 const {AddonManager}=ChromeUtils.importESModule("resource://gre/modules/AddonManager.sys.mjs");
 const loc=Services.locale.appLocaleAsBCP47,zh=loc.startsWith('zh');
 result.version=Zotero.version;result.locale=loc;
 try{
 const file=Cc["@mozilla.org/file/local;1"].createInstance(Ci.nsIFile);file.initWithPath(Services.prefs.getStringPref("themeToggle.integrationXPI"));
 const installer=await AddonManager.getInstallForFile(file);await installer.install();addon=await AddonManager.getAddonByID(ID);await until(()=>item(first));
 await stage("translated labels",async()=>{
   const expected=zh?["当前: 跟随系统","点击切换到: 浅色模式"]:["Current: Follow system","Click to switch to: Light mode"];
   Services.prefs.setIntPref(P,2);const b=item(first);
   result.observations.labels=[b.getAttribute("tooltiptext"),b.getAttribute("aria-label")];
   ok("Translated current and next tooltip in "+loc,b.getAttribute("tooltiptext")===expected.join("\n"));
   ok("Translated accessible action in "+loc,b.getAttribute("aria-label")===expected[1]);
 });
 await stage("Tools → Plugins",async()=>{
    first.document.getElementById("menu_addons").doCommand();const mgr=await until(()=>Services.wm.getMostRecentWindow("zotero:basicViewer"));
    try{
     const doc=await until(()=>{const d=mgr.document.querySelector("browser")?.contentDocument;return d?.querySelector("addon-card")&&d;});
     const card=await until(()=>[...doc.querySelectorAll("addon-card")].find(x=>x.addon?.id===ID||x.getAttribute("addon-id")===ID));
     ok("Tools → Plugins lists the locally admitted package as active",card.addon?.isActive===true);
     const fileAction=doc.querySelector('[action="install-from-file"]');
     ok("Plugin manager offers Install Plugin From File",!!fileAction);
    }finally{mgr.close();}
 });
 await stage("second library window",async()=>{
    first.document.getElementById("menu_newWindow").doCommand();
    second=await until(()=>Zotero.getMainWindows().find(w=>w!==first && item(w)));
    ok("File → New Window attaches exactly one toolbar button",second.document.querySelectorAll('#'+B).length===1);
    ok("New window button is adjacent to Sync",item(second).nextElementSibling?.id==="zotero-tb-sync");
    Services.prefs.setIntPref(P,1);item(second).click();await until(()=>item(first).getAttribute('data-mode')==='dark'&&item(second).getAttribute('data-mode')==='dark'&&first.matchMedia('(prefers-color-scheme: dark)').matches&&second.matchMedia('(prefers-color-scheme: dark)').matches);
    ok("Second-window click changes native appearance in both real windows",Services.prefs.getIntPref(P)===0);
 });
 await stage("Settings → color scheme",async()=>{
   let pref=Zotero.Utilities.Internal.openPreferences('zotero-prefpane-general');
   try{
    let grp=()=>pref.document.getElementById('color-scheme');await until(()=>grp());const group=grp();
    let ctl=group.querySelector('[value="1"]'); ctl.scrollIntoView({block:'center'});await wait(450);
    result.observations.settingsBefore={radio:group.value,pref:Services.prefs.getIntPref(P),html:ctl.outerHTML,rect:ctl.getBoundingClientRect().toJSON()};
    group.selectedItem=ctl; ctl.doCommand(); result.observations.settingsInput='native XUL radio selection and command; no direct preference writes';
    await until(()=>Services.prefs.getIntPref(P)===1&&item(first).getAttribute('data-mode')==='light'&&(!second||item(second).getAttribute('data-mode')==='light'));
    ok("Actual Settings radio updates toolbar(s)",true);
   }finally{pref?.close();}
 });
 await stage("PDF reader tab",async()=>{
   const f=Cc["@mozilla.org/file/local;1"].createInstance(Ci.nsIFile);f.initWithPath(Services.prefs.getStringPref("themeToggle.integrationPDF"));const a=await Zotero.Attachments.importFromFile({file:f,libraryID:Zotero.Libraries.userLibraryID});
   reader=await Zotero.Reader.open(a.id,null,{window:first});await reader._waitForReader();await until(()=>reader._internalReader);
   ok("Synthetic PDF opened in actual Zotero reader tab",!!reader.tabID && first.Zotero_Tabs.selectedID===reader.tabID);
   const b=item(first),r=b.getBoundingClientRect();ok("Reader tab shows same global toolbar button",r.width>0&&r.height>0&&!b.hidden);
   Services.prefs.setIntPref(P,1);b.click();await until(()=>first.matchMedia('(prefers-color-scheme: dark)').matches&&b.getAttribute('data-mode')==='dark');
   ok("Click while reading applies native dark mode, keeps PDF selected",Services.prefs.getIntPref(P)===0&&first.Zotero_Tabs.selectedID===reader.tabID);
 });
 await stage("multiple-window lifecycle",async()=>{
   if(!second||second.closed)throw Error("second window not open");
   await addon.disable();await until(()=>!item(first)&&!item(second));
   ok("Disable removes button and stylesheet from BOTH windows",![first,second].some(w=>w.document.getElementById('septyagu-theme-toggle-style')));
   await addon.enable();await until(()=>item(first)&&item(second));ok("Re-enable attaches once in each window",[first,second].every(w=>w.document.querySelectorAll('#'+B).length===1));
   second.close();await until(()=>second.closed);Services.prefs.setIntPref(P,0);item(first).click();ok("After closing second window, first still cycles exactly once",Services.prefs.getIntPref(P)===2);
 });
 Services.prefs.setIntPref(P,1);Services.prefs.savePrefFile(null);
 result.activeAtShutdown=!!addon.isActive;
 }catch(e){result.testError=String(e);}
 result.pluginErrors=Services.console.getMessageArray().map(m=>m.message).filter(m=>/Theme Toggle:|septyagu-theme-toggle.*(?:error|exception)/i.test(m));
 result.pass=!result.testError&&result.checks.every(x=>x.pass);
 await IOUtils.writeJSON(Services.prefs.getStringPref("themeToggle.integrationResult"),result);Services.startup.quit(Ci.nsIAppStartup.eAttemptQuit);
}
