# Contributing / 参与贡献

欢迎提交问题、测试记录和小范围修复。先从 [README](README.md) 下载当前发行版，再按 [验收说明](docs/TESTING.md) 复现。

反馈问题时，请注明：

- Minke、DSH、操作系统和 Chrome 版本（适用时）；
- 实际任务、可复现步骤、期望结果和实际结果；
- 如果相关，提供脱敏的截图或工具错误。不要上传账号、密钥或真实私人网页数据。

开发与测试使用 `pnpm install --frozen-lockfile --ignore-scripts`、`pnpm run build:client`、`pnpm run check` 和 `pnpm test`。原生 macOS 构建需要 Xcode Command Line Tools，详见 [TESTING.md](docs/TESTING.md#build)。有 GUI 变化的 PR 请提供实际运行结果，而非仅构建成功。

当前特别欢迎 Windows / Linux 的浏览器扩展安装反馈，以及不同尺寸和分辨率下的光标可见性测试。请保留用户自己的标签、鼠标和应用状态。
