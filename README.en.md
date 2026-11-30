<p align="center"><img src=".github/media/minke.png" width="96" alt="Minke logo"></p>

# Minke

Computer use for DeepSeek Harness: operate macOS apps and Chrome pages with a visible, independent whale-themed cursor.

[Download the DSH plugin](https://github.com/heerte869-droid/minke/releases/download/v0.4.18/local-dsh-whale-computer-0.4.18.tgz) · [Chrome extension](https://github.com/heerte869-droid/minke/releases/download/v0.4.18/DSH-Chrome-0.4.18.zip) · [中文](README.md)

![DSH controls the macOS Calculator and opens a GitHub release in Chrome](.github/media/minke-in-action.gif)

![Chrome form filtering demo, recorded from the real browser adapter](.github/media/chrome-form-0418.gif)

[60fps native cursor comparison](https://github.com/heerte869-droid/minke/releases/download/v0.4.18/Minke-native-motion-60fps.mp4) · [Chrome form demo](https://github.com/heerte869-droid/minke/releases/download/v0.4.18/Minke-Chrome-form-60fps.mp4)

## Install

1. Download the DSH TGZ; do not extract it.
2. In DeepSeek Harness, open **Plugins → Add plugin** and provide the file path.
3. For Chrome control, also load the accompanying unpacked Chrome extension using the browser control settings.

For the DSH CLI's web profile, install the prebuilt bundle directly:

```bash
dsh plugin --profile web add --ignore-scripts https://github.com/heerte869-droid/minke/releases/download/v0.4.18/local-dsh-whale-computer-0.4.18.tgz
```

The prebuilt native helper targets Apple Silicon Macs (macOS 14+). Tested DSH releases: 0.2.2-rc.3, 0.2.2-rc.5, and 0.2.3-alpha.2. Chromium browser compatibility is checked on Windows and Linux; native desktop use on those platforms has not been tested.

[Build and test](docs/TESTING.md#build) · [Contribute](CONTRIBUTING.md) · [MIT](LICENSE)

Independent community project, not affiliated with DeepSeek.
