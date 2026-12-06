# Kimi Code Custom UI

为 Windows 版 Kimi Code Desktop 添加启动动画、自适应壁纸、侧栏配色和聊天背景。非官方补丁，可随时卸载恢复。

An unofficial, reversible customization for Kimi Code Desktop on Windows: startup animation, adaptive wallpapers, sidebar colors, and chat backgrounds.

<img width="2677" height="1750" alt="屏幕截图 2026-12-07 041022" src="https://github.com/user-attachments/assets/244de24f-55ae-401b-a892-6767358027c7" />

---

## 中文

### 功能

- 约 1.75 秒的月牙、星轨启动动画，支持点击或按键跳过。
- 新会话页显示壁纸，可调整输入区位置和背景定位。
- 自动分析图片整体亮度，避免局部深色人物或衣服造成误判。
- 图片与主题深浅不一致时，自动添加白色或黑色遮罩。
- 根据壁纸左右边缘分别为两侧栏取色，并校正文字对比度。
- 聊天页支持固定背景图或自动生成的纯色背景。
- 浅色主题下中央比两侧更浅，深色主题下中央比两侧更深。
- 支持浅色、深色及跟随系统主题。
- 不联网、不读取账号数据，不修改模型、权限或代理功能。

### 环境要求

- Windows 10 或 Windows 11。
- Windows 版 Kimi Code Desktop。
- Windows 自带的 PowerShell 5.1 或更高版本。
- 不需要 Node.js、npm、Python 或任何第三方依赖。

目前仅提供 Windows 安装脚本。其他操作系统需要自行适配安装路径和脚本。

### 安装

1. 下载并**完整解压**发布包，不要直接在 ZIP 内运行。
2. 完全退出 Kimi Code，包括系统托盘中的进程。
3. 双击 `install.cmd`。
4. 重新打开 Kimi Code。

默认安装位置为：

```text
%LOCALAPPDATA%\Programs\Kimi Code\resources
```

如果安装在自定义位置，可在同一个命令行窗口中指定资源目录：

```bat
set KIMI_CODE_RESOURCES=D:\path\to\Kimi Code\resources
install.cmd
```

Kimi Code 升级后，如果效果被覆盖，重新运行 `install.cmd` 即可。

### 卸载与恢复

1. 完全退出 Kimi Code。
2. 双击 `uninstall.cmd`。
3. 重新打开 Kimi Code。

卸载只移除本补丁的注入标记和 `kimi-custom-ui` 素材目录，不会覆盖其他改动。安装时创建的原始 `boot.js` 备份保存在运行目录的 `backups/` 中；该目录由安装程序生成，不包含在发布包中。

### 默认壁纸

发布包包含两张壁纸：

- `payload/assets/dark-wallpaper.jpg`：深色壁纸，默认启用，人物在右，输入区在左。
- `payload/assets/light-wallpaper.jpg`：浅色壁纸，人物在左，输入区在右。

要切换到浅色壁纸，将 `settings.light.example.json` 的内容复制到 `settings.json`，然后重新运行 `install.cmd`。

### 使用自己的壁纸

1. 将 JPG 或 PNG 图片复制到 `payload/assets/`。
2. 修改 `settings.json` 中的 `image`。
3. 根据人物位置设置 `contentSide` 和 `backgroundPosition`。
4. 重新运行 `install.cmd`。

示例：

```json
{
  "image": "assets/light-wallpaper.jpg",
  "tone": "auto",
  "overlayOpacity": 0.45,
  "sidebars": "auto",
  "contentSide": "right",
  "backgroundPosition": "42% center",
  "chatBackground": "image",
  "chatOverlayOpacity": 0.72,
  "chatBackgroundPosition": "50% center"
}
```

### 配置项

| 配置 | 可选值 | 说明 |
| --- | --- | --- |
| `image` | `assets/` 内的相对路径 | 首页、启动动画和聊天背景共用的图片 |
| `tone` | `auto` / `dark` / `light` | 图片深浅模式；手动值会覆盖自动检测 |
| `overlayOpacity` | `0`–`0.85` | 首页图片与主题深浅不一致时的遮罩强度 |
| `sidebars` | `auto` / `off` | 是否启用双侧栏自动取色 |
| `contentSide` | `left` / `right` | 新会话输入区的位置 |
| `backgroundPosition` | CSS 位置值 | 新会话页及启动动画的图片定位 |
| `chatBackground` | `image` / `color` | 正在进行的对话使用背景图或纯色 |
| `chatOverlayOpacity` | `0`–`0.95` | 聊天背景图模式的独立遮罩强度 |
| `chatBackgroundPosition` | CSS 位置值 | 聊天页固定背景图的定位 |

`chatOverlayOpacity` 默认高于首页遮罩，以保证长篇聊天、工具调用记录和代码的可读性。`sidebars: "off"` 只关闭侧栏取色，不会关闭聊天背景。

### 文件结构

```text
kimi-custom-ui/
├─ install.cmd
├─ uninstall.cmd
├─ settings.json
├─ settings.light.example.json
├─ README.md
├─ LICENSE
├─ NOTICE.md
├─ scripts/
│  ├─ Install-KimiCustomUI.ps1
│  └─ Uninstall-KimiCustomUI.ps1
└─ payload/
   ├─ custom-boot.js
   ├─ custom-ui.css
   └─ assets/
      ├─ dark-wallpaper.jpg
      └─ light-wallpaper.jpg
```

### 工作原理与注意事项

- 安装器只向 Kimi Code 的 `desktop-dist/boot.js` 添加一段带标记的加载代码，原始文件会先备份。
- 图片分析在本地 Canvas 中完成，使用亮度均值与中位数的混合评分。
- 侧栏和中央颜色会自动校正文字对比度。
- 聊天背景图固定在窗口坐标中，滚动聊天或开关侧栏不会带动图片。
- 这是非官方界面补丁。Kimi Code 更新可能改变页面结构或覆盖补丁。
- 项目代码采用 [MIT License](LICENSE)。
- Kimi 拟人形象来自哔哩哔哩 UP 主 [ZipZipPipe](https://space.bilibili.com/4168597)；深色壁纸由其发布，浅色壁纸由项目维护者基于该形象使用 Kimi K3 图像生成插件生成。完整声明见 [NOTICE.md](NOTICE.md)。
- MIT 许可证不自动适用于角色形象和壁纸；使用或再分发素材时，请遵循原作者要求并保留署名。

---

## English

### Features

- A roughly 1.75-second crescent-and-orbit startup animation with click/keypress skip.
- A customizable new-session wallpaper, composer placement, and background position.
- Whole-image luminance analysis that avoids misclassification from dark clothing or a dark subject.
- Automatic white or black overlays when image tone and UI theme do not match.
- Independent left/right sidebar colors sampled from the corresponding image edges, with text-contrast correction.
- Fixed-image or generated solid-color backgrounds for ongoing chats.
- A lighter center than both sidebars in light themes, and a darker center in dark themes.
- Light, dark, and system theme support.
- No network access, account-data collection, or changes to models, permissions, or agent behavior.

### Requirements

- Windows 10 or Windows 11.
- Kimi Code Desktop for Windows.
- PowerShell 5.1 or later, included with Windows.
- No Node.js, npm, Python, or third-party packages.

Only Windows installers are provided. Other operating systems require platform-specific paths and scripts.

### Install

1. Download and **fully extract** the release. Do not run it from inside the ZIP file.
2. Fully exit Kimi Code, including its system-tray process.
3. Double-click `install.cmd`.
4. Reopen Kimi Code.

Default resource location:

```text
%LOCALAPPDATA%\Programs\Kimi Code\resources
```

For a custom installation, set the resource directory in the same command window:

```bat
set KIMI_CODE_RESOURCES=D:\path\to\Kimi Code\resources
install.cmd
```

If a Kimi Code update removes the customization, run `install.cmd` again.

### Uninstall and restore

1. Fully exit Kimi Code.
2. Double-click `uninstall.cmd`.
3. Reopen Kimi Code.

Uninstalling removes only this patch's marked injection and its `kimi-custom-ui` payload directory. Other changes are preserved. Original `boot.js` backups are created under `backups/` next to the installer at runtime; this directory is not included in the release.

### Included wallpapers

- `payload/assets/dark-wallpaper.jpg`: dark wallpaper, enabled by default; subject on the right, composer on the left.
- `payload/assets/light-wallpaper.jpg`: light wallpaper; subject on the left, composer on the right.

To use the light wallpaper, copy the contents of `settings.light.example.json` into `settings.json`, then run `install.cmd` again.

### Use your own wallpaper

1. Copy a JPG or PNG into `payload/assets/`.
2. Set `image` in `settings.json`.
3. Adjust `contentSide` and `backgroundPosition` for the subject placement.
4. Run `install.cmd` again.

See the JSON example in the Chinese section above; the same configuration applies to both languages.

### Settings

| Setting | Values | Description |
| --- | --- | --- |
| `image` | Relative path inside `assets/` | Shared image for startup, new sessions, and image-mode chats |
| `tone` | `auto` / `dark` / `light` | Image tone; a manual value overrides detection |
| `overlayOpacity` | `0`–`0.85` | New-session overlay strength when image tone and theme differ |
| `sidebars` | `auto` / `off` | Enable or disable adaptive sidebar colors |
| `contentSide` | `left` / `right` | New-session composer placement |
| `backgroundPosition` | CSS position | Image position for new sessions and startup |
| `chatBackground` | `image` / `color` | Background mode for ongoing chats |
| `chatOverlayOpacity` | `0`–`0.95` | Independent overlay strength for image-mode chats |
| `chatBackgroundPosition` | CSS position | Fixed chat wallpaper position |

The default chat overlay is stronger than the new-session overlay to keep long conversations, tool records, and code readable. `sidebars: "off"` disables sidebar coloring only; chat backgrounds remain active.

### How it works and limitations

- The installer adds a marked loader to `desktop-dist/boot.js` after backing up the original file.
- Image analysis runs locally in Canvas using a blend of mean and median luminance.
- Sidebar and center colors receive automatic text-contrast correction.
- Chat wallpaper is fixed to the window, so scrolling and sidebar resizing do not move it.
- This is an unofficial UI patch. Kimi Code updates may overwrite it or change the DOM selectors it uses.
- The project code is licensed under the [MIT License](LICENSE).
- The Kimi character is community artwork by Bilibili creator [ZipZipPipe](https://space.bilibili.com/4168597), who also published the dark wallpaper. The light wallpaper was generated from the character by the project maintainer using Kimi K3 with an image-generation plugin. See [NOTICE.md](NOTICE.md) for the full attribution.
- The MIT License does not automatically cover the character or wallpapers. Follow the original creator's requirements and retain attribution when using or redistributing these assets.
