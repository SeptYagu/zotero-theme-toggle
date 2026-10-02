/* global Zotero, Services */
"use strict";

const PREF = "browser.theme.toolbar-theme";
const BUTTON_ID = "septyagu-theme-toggle-button";
const STYLE_ID = "septyagu-theme-toggle-style";
const windows = new Map();
let rootURI;
let active = false;

function strings() {
  return Services.locale.appLocaleAsBCP47.startsWith("zh")
    ? { light: "浅色模式", dark: "深色模式", auto: "跟随系统",
      current: "当前", next: "点击切换到" }
    : { light: "Light mode", dark: "Dark mode", auto: "Follow system",
      current: "Current", next: "Click to switch to" };
}

function currentMode() {
  const mode = Services.prefs.getIntPref(PREF, 2);
  return [0, 1, 2].includes(mode) ? mode : 2;
}

function nextMode() { return ({ 2: 1, 1: 0, 0: 2 })[currentMode()]; }

function update(win) {
  const state = windows.get(win);
  if (!state) return;
  const text = strings();
  const names = { 0: text.dark, 1: text.light, 2: text.auto };
  const keys = { 0: "dark", 1: "light", 2: "auto" };
  const label = `${text.next}: ${names[nextMode()]}`;
  state.button.setAttribute("label", label);
  state.button.setAttribute("aria-label", label);
  state.button.setAttribute("tooltiptext", `${text.current}: ${names[currentMode()]}\n${label}`);
  state.button.setAttribute("data-mode", keys[currentMode()]);
  state.button.setAttribute("data-next-mode", keys[nextMode()]);
}

function setMode(mode) {
  // This is the exact preference bound to Zotero 10.0.3's Appearance radio group.
  Services.prefs.setIntPref(PREF, mode);
}

function attach(win) {
  if (!active || win.closed || windows.has(win)) return;
  const doc = win.document;
  const toolbar = doc.getElementById("zotero-tabs-toolbar");
  if (!toolbar) {
    Zotero.logError(new Error("Theme Toggle: Zotero's top toolbar was not found"));
    return;
  }
  const style = doc.createElementNS("http://www.w3.org/1999/xhtml", "style");
  style.id = STYLE_ID;
  style.textContent = `
    #${BUTTON_ID} {
      -moz-window-dragging: no-drag;
      -moz-context-properties: stroke;
      stroke: currentColor;
    }
    #${BUTTON_ID}[data-next-mode="light"] { list-style-image: url("${rootURI}icons/sun.svg"); }
    #${BUTTON_ID}[data-next-mode="dark"] { list-style-image: url("${rootURI}icons/moon.svg"); }
    #${BUTTON_ID}[data-next-mode="auto"] { list-style-image: url("${rootURI}icons/auto.svg"); }
    #${BUTTON_ID} .toolbarbutton-icon { width: 20px; height: 20px; }
    #${BUTTON_ID}:focus-visible { outline: 2px solid Highlight; outline-offset: -2px; }
  `;
  doc.documentElement.appendChild(style);

  const button = doc.createXULElement("toolbarbutton");
  button.id = BUTTON_ID;
  button.classList.add("zotero-tb-button");
  button.setAttribute("tabindex", "0");
  const command = () => setMode(nextMode());
  button.addEventListener("command", command);
  const media = win.matchMedia("(prefers-color-scheme: dark)");
  const onChange = () => update(win);
  media.addEventListener("change", onChange);
  windows.set(win, { button, style, command, media, onChange });
  toolbar.insertBefore(button, doc.getElementById("zotero-tb-sync"));
  update(win);
}

function detach(win) {
  const state = windows.get(win);
  if (!state) return;
  state.media.removeEventListener("change", state.onChange);
  state.button.removeEventListener("command", state.command);
  state.button.remove();
  state.style.remove();
  windows.delete(win);
}

const prefObserver = {
  observe() {
    for (const win of windows.keys()) update(win);
  }
};

function startup(data) {
  rootURI = data.rootURI;
  active = true;
  Services.prefs.addObserver(PREF, prefObserver);
  for (const win of Zotero.getMainWindows()) attach(win);
  // Never block plugin initialization while waiting for the main window.
  Zotero.uiReadyPromise.then(() => {
    if (active) for (const win of Zotero.getMainWindows()) attach(win);
  }).catch(error => Zotero.logError(error));
}

function shutdown() {
  active = false;
  Services.prefs.removeObserver(PREF, prefObserver);
  for (const win of [...windows.keys()]) detach(win);
}

function onMainWindowLoad({ window }) { attach(window); }
function onMainWindowUnload({ window }) { detach(window); }
function install() {}
function uninstall() {}
