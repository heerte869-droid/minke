# 验收方式

发布前，将 TGZ 通过支持的 DSH 版本分别安装到临时配置，验证插件能够载入。已验收的精确版本记录在 `scripts/tested-dsh-versions.json`，`pnpm run check` 校验安装包声明和 DSH peer 的范围。网页光标按 128 CSS px × 3 准备栅格图，改美术后需复测热点与浅色、深色背景。

`pnpm test` 运行测试目录中的 Node 测试；macOS GUI、权限提示等需要显式选择的原生场景会显示为跳过。可用 `WHALE_TEST_CHROMIUM` 指定测试浏览器的可执行文件。仓库 CI 采用 macOS 环境，执行构建、静态检查和默认测试。

## Chrome 真机引擎测试

先执行 `pnpm run build:client`。设置 `WHALE_TEST_CHROMIUM` 为支持加载未打包扩展的 Chrome for Testing 可执行文件。以下指令使用独立配置，保留日常 Chrome 的标签和设置。

```sh
WHALE_TEST_HEADLESS=1 node scripts/accept-browser-extension.mjs
WHALE_TEST_VIDEO=/path/to/local-film.mp4 WHALE_FORM_ARTIFACTS=/path/to/results node scripts/accept-enhanced-playback.mjs
```

长时用例请提供至少 50 秒的本地 MP4。测量包括初次后台播放、超过 30 秒后的实际进度、切入同一播放器、光标像素以及停止后的调试连接释放。带 `--public-bilibili` 时，第二条指令会在无登录的临时配置访问真实网站；站点状态会影响结果。

首次使用回归覆盖空配置、手动停止跨重启、会话唤醒、缺少浏览器扩展时的工具回执，以及安装包中原生组件的执行权限。离线视频验收同时记录 DSH 工具入口的延迟。

0.4.0 已在 Apple Silicon macOS、DSH 0.2.2-rc.3 / rc.5 的测试环境构建和回归。此前双扩展的日常桌面采样记录不计入此单扩展版的验收。

## 原生光标动效（0.4.18）

在同一临时 Mac App 中，以 64pt 光标依次观察文本框和按钮的实际操作落点。仅采集独立 helper 的光标窗口，在固定坐标区域记录 ScreenCaptureKit 完成帧；不是从插值公式推算帧数。该次同场景采样中，0.4.17 的起步位置间隔约 117 ms，0.4.18 两种模式的最长移动区间采样间隔约 33 ms，其余多数约 16.7 ms。实际效果见 [原速对照视频](https://github.com/heerte869-droid/minke/releases/download/v0.4.18/Minke-native-motion-60fps.mp4)。不代表所有硬件与场景都能持续满帧。

开发用采样器为 `scripts/fixture-overlay-render-probe.swift`，仅接受对应的测试 helper 和 disposable fixture 窗口，不请求录屏授权。可见性、跨屏和生命周期的纯原生回归通过 `test/cursor-policy.test.mjs` 执行。

### 动作时序（0.4.19）

默认流畅模式等待可见光标到达控件，然后重新验证目标并执行输入。原生陪伴和整洁模式的实际捕获中，落点分别比独立按钮事件早约 45 ms、55 ms；极速模式的渲染等待为 0 ms。实际 Chrome 扩展在同一可见表单中切换流畅 → 极速 → 流畅，点击时光标位置均准确，搜索操作约 242、5、245 ms。隐藏任务不等待移动。

`test/cursor-arrival.test.mjs` 检查真实 DOM 操作触发时的光标位置、无动画、目标变化与后台快速路径；`test/browser.test.mjs` 检查 CDP 输入前的实际指针位置。使用独立 Chrome 配置可运行 `node scripts/accept-extension-forms.mjs --motion-check` 验证实际扩展与 DSH 工具路径。

### 连续操作与重绘（0.4.20）

在独立 AI Desktop 上录制真实 macOS 计算器的内容区，清除、1、6、8、乘、3、等于七次操作均在光标到达后执行，显示结果 504。采集的 240 个真实完成帧均可见光标；六段移动均记录到中间位置，右侧与底部按键的尺寸变化也随移动连续过渡。Chrome 的整洁与陪伴模式分别验证 DOM 控件替换后光标仍留在最后操作位置；两个网页适配器还在帧回调停顿的条件下验证输入前落点正确。设置保存失败仍提供反馈，成功切换只显示已选控件。

### DSH 0.2.3-alpha.3 / alpha.4（0.4.21）

在两个官方版本的独立 Web profile 中实际安装 Minke，使用 DSH 自身的设置服务切换流畅／极速并恢复初始值，然后提交权限检查命令，核对宿主确认、原生连接及权限状态读回。两个版本均通过。原生 helper 与 0.4.20 实测二进制一致。

如果 DSH 拒绝设置修改，请先检查插件管理中是否存在加载失败的其他插件；宿主重新核对配置时，失效的本地插件路径也可能导致设置整体提交失败。

<a id="build"></a>
## 在 macOS 从源码构建

需要 Node.js 22.19+、pnpm 10.24.0 和 Xcode Command Line Tools。在仓库根目录执行：

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm run build:client
pnpm run build:native
pnpm run check
pnpm test
pnpm pack
```
