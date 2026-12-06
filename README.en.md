<p align="center"><img src=".github/media/minke.png" width="96" alt="Minke logo"></p>

# Minke · DSH Computer Use

Computer use for DeepSeek Harness: operate macOS apps and Chrome pages with a visible, independent whale-themed cursor.

[Download the DSH plugin](https://github.com/heerte869-droid/minke/releases/download/v0.4.21/local-dsh-whale-computer-0.4.21.tgz) · [Chrome extension](https://github.com/heerte869-droid/minke/releases/download/v0.4.21/DSH-Chrome-0.4.21.zip) · [中文](README.md)

![Minke uses the macOS Calculator to calculate 168 × 3 and filters hotel options on a local Chrome demo page](.github/media/minke-in-action-0420.gif)

[Calculator video](https://github.com/heerte869-droid/minke/releases/download/v0.4.20/Minke-Calculator-60fps.mp4) · [Chrome video](https://github.com/heerte869-droid/minke/releases/download/v0.4.20/Minke-Chrome-form-60fps.mp4) · [Technical verification](docs/TESTING.md)

## Install

1. Download the DSH TGZ; do not extract it.
2. In DeepSeek Harness, open **Plugins → Add plugin** and provide the file path.
3. For Chrome control, also load the accompanying unpacked Chrome extension using the browser control settings.

Minke is an independent computer-use provider. Disable another active Computer Use provider in the same DSH profile before enabling Minke.

For the DSH CLI's web profile, install the prebuilt bundle directly:

```bash
dsh plugin --profile web add --ignore-scripts https://github.com/heerte869-droid/minke/releases/download/v0.4.21/local-dsh-whale-computer-0.4.21.tgz
```

The prebuilt native helper targets Apple Silicon Macs (macOS 14+). Tested DSH releases: 0.2.2-rc.3, 0.2.2-rc.5, and 0.2.3-alpha.2, .3 and .4. Chromium browser compatibility is checked on Windows and Linux; native desktop use on those platforms has not been tested.

[Build and test](docs/TESTING.md#build) · [Contribute](CONTRIBUTING.md) · [MIT](LICENSE)

If Minke is useful to you, consider starring the project. [Issues and feedback](https://github.com/heerte869-droid/minke/issues) are welcome.

Independent community project, not affiliated with DeepSeek.
