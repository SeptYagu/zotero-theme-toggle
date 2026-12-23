function startup(){if(!Services.prefs.getBoolPref('themeToggle.integrationProfile',false))return;Zotero.uiReadyPromise.then(async()=>{
const {AddonManager}=ChromeUtils.importESModule("resource://gre/modules/AddonManager.sys.mjs");
const w=Zotero.getMainWindows()[0], B="septyagu-theme-toggle-button", P="browser.theme.toolbar-theme";
const a=await AddonManager.getAddonByID("theme-toggle@septyagu.local");
const check={realApp:Zotero.version,bootVersion:a?.version,activeAtBoot:a?.isActive,compatibleAtBoot:a?.isCompatible};
for(let i=0;i<100&&!w.document.getElementById(B);i++)await Zotero.Promise.delay(80);
check.oneButton=w.document.querySelectorAll('#'+B).length===1;check.persistedPref=Services.prefs.getIntPref(P);check.buttonMode=w.document.getElementById(B)?.getAttribute("data-mode");
w.document.getElementById(B)?.click();check.clickedMode=Services.prefs.getIntPref(P);
if(a)await a.uninstall();
for(let i=0;i<100&&w.document.getElementById(B);i++)await Zotero.Promise.delay(80);
check.removed=!w.document.getElementById(B)&&!w.document.getElementById("septyagu-theme-toggle-style");check.preserved=Services.prefs.getIntPref(P);
check.pass=(check.activeAtBoot&&check.compatibleAtBoot&&check.oneButton&&check.persistedPref===1&&check.buttonMode==="light"&&check.clickedMode===0&&check.removed&&check.preserved===0);
await IOUtils.writeJSON(Services.prefs.getStringPref("themeToggle.integrationResult"),check);Services.startup.quit(Ci.nsIAppStartup.eAttemptQuit);
});}
