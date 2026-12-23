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

**Install range: Zotero 9.0 through 11.0.x.** The 1.0.2 package is disabled by Zotero 11; install 1.0.3 or later. The toolbar and SVGs in 1.0.3 are byte-for-byte the same as in 1.0.2.

The final 1.0.3 XPI passed 29 integration checks each on real Zotero **9.0, 9.0.6, 10.0.8 and 11.0** (Linux x86-64, disposable profiles). On 11.0 it passed 14 additional checks each in English and Simplified Chinese, including a real PDF tab, two library windows, Settings synchronization and disable/re-enable. A cold restart retained the selected mode. In-place upgrades from 1.0.2 were verified on both 10.0.8 and 11.0. Windows and macOS were not rerun for 1.0.3; later 11.0.x builds were not separately tested.

[1.0.3 verification and package SHA-256](tests/verification-1.0.3.json) · [Earlier 9.x matrix](tests/verification-zotero9.json) · [Earlier Windows 10.0.5 test](tests/verification.json)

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

**支持安装到 Zotero 9.0 至 11.0.x。** 旧版 1.0.2 会被 Zotero 11 禁用，请安装 1.0.3 或更新版本。1.0.3 的按钮代码和 SVG 图标与 1.0.2 逐字节相同。

最终 1.0.3 XPI 在 Linux x86-64 上的真实 Zotero **9.0、9.0.6、10.0.8、11.0** 各通过 29 项测试，均使用独立测试档案。11.0 下中英文各通过 14 项附加检查，包含实际 PDF 标签、双窗口、设置联动、禁用和恢复；全新进程重启后保留所选外观。10.0.8 和 11.0 均通过从 1.0.2 原位升级的验证。此版未在 Windows、macOS 或未来 11.0.x 补丁版本另测。

[1.0.3 实测记录及 SHA-256](tests/verification-1.0.3.json) · [早期 9.x 矩阵](tests/verification-zotero9.json) · [早期 Windows 10.0.5 测试](tests/verification.json)

### 开发

运行 `./build.ps1`，插件包输出到 `dist/`。运行 `./tests/run-integration.ps1` 执行本机验证，需要 Node.js 和 Zotero。

后续发布时，验证并上传新的 XPI，再更新 `updates.json` 中的版本、下载地址、兼容范围和 SHA-256 校验值。

源码与插件包采用 [MIT 许可证](LICENSE)。
