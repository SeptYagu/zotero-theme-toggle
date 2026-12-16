# Zotero Theme Toggle

[![Zotero Plugins Atlas grade for Zotero Theme Toggle](https://zoteroplugins.org/badge/zotero-theme-toggle.svg)](https://zoteroplugins.org/p/zotero-theme-toggle)

**One toolbar button to cycle between system, light, and dark modes.**

Zotero already provides native appearance modes, but switching them requires opening Settings. Zotero Theme Toggle brings those controls to the top toolbar, so you can change the interface appearance with one click while working in your library or reading a document.

By **Septyagu**. An independent community plugin for Zotero.

## Features

- Adds one button immediately to the left of Sync in the main window's top toolbar.
- Left-click cycles **System → Light → Dark → System** using Zotero's native appearance setting.
- Works across library and reader tabs in the main window, with no restart required.
- The icon shows the next mode; the tooltip shows the current mode and next action.
- Supports Chinese and English labels and follows changes made in Zotero's appearance settings.
- Disabling or uninstalling removes the button and keeps your chosen appearance setting.

Custom document themes in the reader continue to follow Zotero's native behavior.

## Download

Download the `.xpi` from the [latest release](https://github.com/SeptYagu/zotero-theme-toggle/releases/latest) and load it through **Tools → Plugins → gear menu → Install Plugin From File…**.

If you installed the local `1.0.0` version, manually install `1.0.1` once to get the new metadata and update feed. Versions `1.0.1` and later use this repository's update feed.

## Compatibility

Supported installation range: **Zotero 9.0–10.0.x**. Version 1.0.2 passed 29 integration checks on each of the seven Zotero 9 releases: 9.0–9.0.4 and 9.0.6 on Linux x86-64, and the Windows-only 9.0.5 on Windows x64. The unchanged toolbar implementation was also verified for 1.0.1 on Windows / Zotero 10.0.5. These tests cover installation, native appearance switching, icons, preference persistence, and disable/re-enable/uninstall. Other Windows Zotero 9 releases and macOS were not separately tested.

Tests use an isolated empty profile and data directory. Current Zotero 9 results: [`tests/verification-zotero9.json`](tests/verification-zotero9.json). Previous Windows results: [`tests/verification.json`](tests/verification.json).

## Development

Build with PowerShell; output is written to `dist/`:

```powershell
./build.ps1
```

Run the integration checks with Node.js and a local Zotero installation:

```powershell
./tests/run-integration.ps1
```

Tests use a disposable profile, an isolated temporary data directory, and a debugger connection on localhost. They do not connect to your regular Zotero profile.

The button changes `browser.theme.toolbar-theme`: `2` for system, `1` for light, and `0` for dark. It sits in `zotero-tabs-toolbar`. Plugin lifecycle hooks remove its elements and listeners when disabled or uninstalled.

For future releases, build and verify the XPI, publish it as a GitHub release asset, and update `updates.json` with the version, download URL, compatibility range, and package SHA-256.

References: [official Zotero plugin documentation](https://www.zotero.org/support/dev/zotero_7_for_developers). Licensed under [MIT](LICENSE).

---

## 中文说明

**一个工具栏按钮，循环切换跟随系统、浅色和深色模式。**

Zotero 已经提供官方外观模式，但每次切换都要进入设置。这个插件把切换入口放到顶部工具栏，让你在管理文献或阅读时，只需点击一次就能改变界面外观。

作者：**Septyagu**。这是独立的 Zotero 社区插件。

### 功能

- 在主窗口顶部工具栏、同步按钮左侧增加一个快捷按钮。
- 左键循环：**跟随系统 → 浅色 → 深色 → 跟随系统**，直接使用 Zotero 官方外观设置。
- 在主窗口的文献库和阅读标签页中都可以访问，立即生效，无需重启。
- 图标表示下一次点击的模式，悬停提示显示当前模式和下一次操作。
- 支持中英文提示；在官方设置中修改模式时，按钮也会同步更新。
- 禁用或卸载后会移除按钮，并保留当前模式设置。

阅读器的自定义文档主题仍按 Zotero 的原生行为处理。

### 下载

从[最新版本页面](https://github.com/SeptYagu/zotero-theme-toggle/releases/latest)下载 `.xpi`，在 Zotero 的 **工具 → 插件 → 齿轮菜单 → 从文件安装插件** 中加载。

此前安装本地 `1.0.0` 版本的用户，需要手动安装一次 `1.0.1`，以更新作者、简介及更新地址。从 `1.0.1` 起，插件使用本仓库的更新清单。

### 兼容与验证

支持安装到 **Zotero 9.0 至 10.0.x**。v1.0.2 在七个 Zotero 9 正式版本上各通过 29 项检查：9.0 至 9.0.4 和 9.0.6 用 Linux x86-64 验证，仅有 Windows 版的 9.0.5 用 Windows x64 验证；未改动的按钮实现也曾在 Windows 的 Zotero 10.0.5 上随 v1.0.1 验证。检查涵盖安装、原生外观切换、图标、设置保存和卸载清理。未逐一测试 Windows 的其他 Zotero 9 版本或 macOS。

测试使用独立空配置和临时数据目录，不连接日常 Zotero 配置。Zotero 9 验证见 [`tests/verification-zotero9.json`](tests/verification-zotero9.json)，原 Windows 记录见 [`tests/verification.json`](tests/verification.json)。

### 开发

运行 `./build.ps1`，插件包输出到 `dist/`。运行 `./tests/run-integration.ps1` 执行本机验证，需要 Node.js 和 Zotero。

后续发布时，验证并上传新的 XPI，再更新 `updates.json` 中的版本、下载地址、兼容范围和 SHA-256 校验值。

源码与插件包采用 [MIT 许可证](LICENSE)。
