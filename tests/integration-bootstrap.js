/* Runs only in the disposable profile made by run-integration.ps1. */
function startup() {
  if (!Services.prefs.getBoolPref("themeToggle.integrationProfile", false)) return;
  Zotero.uiReadyPromise.then(runTests).catch(finishError);
}
function install() {}
function uninstall() {}
function shutdown() {}
function onMainWindowLoad() {}
function onMainWindowUnload() {}

const results = [];
const PREF = "browser.theme.toolbar-theme";
const ID = "theme-toggle@septyagu.local";
const BUTTON = "septyagu-theme-toggle-button";
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
function check(condition, message) {
  if (!condition) throw new Error(message);
  results.push(message);
}
async function until(predicate) {
  for (let i = 0; i < 100; i++) {
    if (await predicate()) return;
    await sleep(100);
  }
  throw new Error("Timed out waiting for UI state");
}
async function finishError(error) {
  await writeResult({ passed: false, checks: results, error: String(error), stack: error.stack });
}
async function writeResult(result) {
  const path = Services.prefs.getStringPref("themeToggle.integrationResult");
  await IOUtils.writeJSON(path, { version: Zotero.version, ...result });
  Services.startup.quit(Ci.nsIAppStartup.eAttemptQuit);
}
async function runTests() {
  try {
    const { AddonManager } = ChromeUtils.importESModule("resource://gre/modules/AddonManager.sys.mjs");
    const file = Cc["@mozilla.org/file/local;1"].createInstance(Ci.nsIFile);
    file.initWithPath(Services.prefs.getStringPref("themeToggle.integrationXPI"));
    const installer = await AddonManager.getInstallForFile(file);
    try { await installer.install(); }
    catch (error) {
      const messages = Services.console.getMessageArray().map(message => message.message).filter(message => /manifest|extension|install|addon/i.test(message));
      throw new Error(`${error}; code=${installer.error}; details=${JSON.stringify(messages.slice(-15))}`);
    }
    const addon = await AddonManager.getAddonByID(ID);
    check(addon && addon.isActive && addon.isCompatible, "Packaged XPI installs and is active on Zotero " + Zotero.version + "; status=" + JSON.stringify(addon && { isActive: addon.isActive, isCompatible: addon.isCompatible, userDisabled: addon.userDisabled, appDisabled: addon.appDisabled, signedState: addon.signedState, blocklistState: addon.blocklistState }));
    const win = Zotero.getMainWindows()[0];
    const doc = win.document;
    await until(() => doc.getElementById(BUTTON));
    let button = doc.getElementById(BUTTON);
    check(button.parentNode.id === "zotero-tabs-toolbar", "Button is in the global top toolbar");
    check(button.nextElementSibling.id === "zotero-tb-sync", "Button is directly before Sync");
    const bounds = button.getBoundingClientRect();
    check(bounds.width > 0 && bounds.height > 0, "Button has a visible layout");
    Services.prefs.setIntPref(PREF, 2);
    button.click();
    check(Services.prefs.getIntPref(PREF) === 1, "Toolbar button click triggers exactly one mode transition");

    for (const [before, after, name] of [[2, 1, "light"], [1, 0, "dark"], [0, 2, "auto"]]) {
      Services.prefs.setIntPref(PREF, before);
      await sleep(150);
      button.dispatchEvent(new win.Event("command", { bubbles: true }));
      check(Services.prefs.getIntPref(PREF) === after, "Left-click command cycles " + before + " to " + after);
      check(button.getAttribute("data-mode") === name, "Button state follows official preference: " + name);
      const expectedDark = after === 0;
      if (after !== 2) {
        await until(() => win.matchMedia("(prefers-color-scheme: dark)").matches === expectedDark);
        check(true, "Native UI color scheme changes immediately: " + name);
      }
      const image = win.getComputedStyle(button).listStyleImage;
      check(image.includes(".svg"), "Mode has a toolbar icon: " + name);
      const loadedImage = new win.Image();
      await new Promise((resolve, reject) => {
        loadedImage.onload = resolve;
        loadedImage.onerror = () => reject(new Error("Icon cannot load: " + image));
        loadedImage.src = image.match(/url\(["']?(.*?)["']?\)$/)[1];
      });
      check(loadedImage.naturalWidth === 20, "Packaged icon loads: " + name);
    }
    Services.prefs.setIntPref(PREF, 1);
    check(button.getAttribute("data-mode") === "light", "External settings changes update the button");
    check(button.getAttribute("aria-label").length > 0, "Button has an accessible action label");
    check(button.getAttribute("tooltiptext").includes("\n"), "Tooltip shows current mode and next action");

    await addon.disable();
    await until(() => !doc.getElementById(BUTTON));
    check(!doc.getElementById("septyagu-theme-toggle-style"), "Disable removes button and stylesheet");
    check(Services.prefs.getIntPref(PREF) === 1, "Disable preserves the official mode setting");
    Services.prefs.setIntPref(PREF, 0);
    await addon.enable();
    await until(() => doc.getElementById(BUTTON));
    button = doc.getElementById(BUTTON);
    check(doc.querySelectorAll("#" + BUTTON).length === 1, "Re-enable creates exactly one button");
    check(button.getAttribute("data-mode") === "dark", "Re-enable reads existing mode");
    button.dispatchEvent(new win.Event("command", { bubbles: true }));
    check(Services.prefs.getIntPref(PREF) === 2, "Re-enabled button keeps the three-mode cycle");
    Services.prefs.setIntPref(PREF, 1);
    Services.prefs.savePrefFile(null);
    const prefsFile = PathUtils.join(Services.dirsvc.get("ProfD", Ci.nsIFile).path, "prefs.js");
    await until(async () => (await IOUtils.readUTF8(prefsFile)).includes('user_pref("' + PREF + '", 1)'));
    check(true, "Selected mode is saved in the profile");
    await addon.uninstall();
    await until(() => !doc.getElementById(BUTTON));
    check(true, "Uninstall removes toolbar UI");
    await writeResult({ passed: true, checks: results });
  }
  catch (error) { await finishError(error); }
}
