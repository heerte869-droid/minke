<p align="center"><img src=".github/media/minke.png" alt="Minke 鲸鱼娘抱着箭头光标" width="96"></p>

<h1 align="center">Minke</h1>

<p align="center">让 DeepSeek Harness 操作 Mac 应用和 Chrome 网页。用独立的鲸鱼娘光标，看见 AI 正在操作哪里。</p>

<p align="center"><a href="https://github.com/heerte869-droid/minke/releases/download/v0.4.19/local-dsh-whale-computer-0.4.19.tgz"><strong>下载 DSH 插件</strong></a>　·　<a href="https://github.com/heerte869-droid/minke/releases/download/v0.4.19/DSH-Chrome-0.4.19.zip">下载 Chrome 扩展</a>　·　<a href="#install">安装方法</a>　·　<a href="https://github.com/heerte869-droid/minke/releases">所有版本</a>　·　<a href="README.en.md">English</a></p>

## 实机演示

**Mac 原生应用与 Chrome 实际任务** · 用计算器算出 168 × 3 = 504，再浏览 GitHub 发行页。

![DSH 在 macOS 计算器中算出 168 × 3 = 504，并在 Chrome 中展开 GitHub Release 资产列表](.github/media/minke-in-action.gif)

**Chrome 网页操作 · 从三个住宿选项筛到一个**　[观看原速视频](https://github.com/heerte869-droid/minke/releases/download/v0.4.19/Minke-Chrome-form-60fps.mp4)

![0.4.19 浏览器适配器在本地演示页选择条件并选中匹配的 Luma Harbor Hotel](.github/media/chrome-form-0419.gif)

<details><summary>技术验收：原生光标帧率对照</summary>

[观看 0.4.18 原生光标原速对照（60fps MP4）](https://github.com/heerte869-droid/minke/releases/download/v0.4.18/Minke-native-motion-60fps.mp4) · [测试方法](docs/TESTING.md)

</details>

- 操作 Mac 原生控件、Chrome 网页控件，执行点击、填写表单等任务。
- 支持的浏览器后台任务在独立任务标签中运行，保留用户正在使用的标签。
- 光标大小和显示方式可调，随时可以停止操作。

<a id="install"></a>
## 装进 DSH

1. 下载 **[Minke 0.4.19 的 DSH 安装包（.tgz）](https://github.com/heerte869-droid/minke/releases/download/v0.4.19/local-dsh-whale-computer-0.4.19.tgz)**，无需解压。
2. 打开 DSH 左侧的 **插件 → 添加插件**，粘贴该文件的完整路径，点 **安装**。访达中选中文件后按 `⌥⌘C` 可复制路径。
3. 需要操作 Chrome 时，在 DSH 的 **设置 → 电脑控制 → 安装 Chrome 扩展** 中取得扩展目录，也可以解压上方的 Chrome 扩展下载包。在 `chrome://extensions` 开启开发者模式，点 **加载已解压的扩展程序**，选择含 `manifest.json` 的目录。

使用 DSH CLI 的 Web profile 也可直接安装预构建包：

```bash
dsh plugin --profile web add --ignore-scripts https://github.com/heerte869-droid/minke/releases/download/v0.4.19/local-dsh-whale-computer-0.4.19.tgz
```

<details>
<summary>查看 DSH 安装窗口</summary>

<img src=".github/media/dsh-install.png" alt="DSH 添加插件窗口，在输入框填写本地 tgz 路径后点击安装" width="560">

</details>

适用 Apple Silicon Mac、macOS 14+、DSH 0.2.2-rc.3、0.2.2-rc.5、0.2.3-alpha.2；Chrome 扩展需要 Chrome 118+。Windows / Linux 已通过 Chromium 适配自动化检查，尚未在这两个系统的 DSH 桌面端实测。

[浏览器连接与权限](docs/EXTENSION.zh.md) · [工具接口](docs/API.md) · [从源码构建](docs/TESTING.md#build) · [MIT 许可](LICENSE) · [素材与第三方说明](THIRD_PARTY_NOTICES.md)

欢迎在 [Issues](https://github.com/heerte869-droid/minke/issues) 分享实际使用任务和问题，也欢迎参与 [测试与贡献](CONTRIBUTING.md)。Minke 是独立社区插件，不是 DeepSeek 官方产品。

This project authorizes [DSH Plugin](https://dsh-plugin.org/) to list this repository and display its plugin information.
