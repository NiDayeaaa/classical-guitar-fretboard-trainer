# 把位练习 · 古典吉他读谱找音

> 一个零依赖、完全离线的古典吉他读谱 × 指板把位练习 Web 应用。  
> A dependency-free, offline web app for classical guitar note reading and fretboard position practice.

![界面预览](preview.png)

**在线演示：** https://nidayeaaa.github.io/classical-guitar-fretboard-trainer/  
**GitHub 仓库：** https://github.com/NiDayeaaa/classical-guitar-fretboard-trainer  
**详细说明：** [使用说明 PDF](docs/使用说明.pdf) · [网页版](docs/使用说明.html)

## 为什么适合直接推广

- **纯静态**：只有 HTML、CSS、JavaScript，没有后端、没有数据库、没有构建步骤。
- **零依赖**：不加载 CDN、字体、统计脚本或任何第三方资源，断网也能用。
- **跨平台**：Windows、macOS、Linux 的现代浏览器都能打开；可整目录复制到 U 盘或另一台电脑。
- **离线运行**：双击 `index.html` 即用；也可以部署成静态网页，让其他人在线练习。
- **专注练习**：随机出题、指板作答、提示、同音异位与正确率统计，没有账号和广告。

## 快速开始

### 方式一：直接打开

1. 下载或克隆本仓库。
2. 双击 `index.html`，用 Chrome、Edge、Firefox 或 Safari 打开。
3. 不需要安装、不需要联网。

Windows 用户也可以双击 `start-windows.bat`，它会用系统默认浏览器打开应用。

macOS / Linux：

```bash
# macOS
open index.html

# Linux
xdg-open index.html
```

也可以运行 `start-mac.command` 或 `start-linux.sh`（首次使用可能需要 `chmod +x`）。

### 方式二：本地静态服务器

个别浏览器会限制 `file://` 页面的本地存储或音频。可在项目目录运行：

```bash
python -m http.server 8000
```

然后访问 `http://localhost:8000`。

### 方式三：GitHub Pages 在线使用

仓库已包含 `.nojekyll`，可直接使用 GitHub Pages：

1. 打开仓库的 **Settings → Pages**。
2. 在 **Build and deployment** 中选择 **Deploy from a branch**。
3. 分支选择 `main`，目录选择 `/ (root)`，保存。
4. 等待部署完成，访问 `https://<你的用户名>.github.io/classical-guitar-fretboard-trainer/`。


## 跨平台与浏览器兼容性

应用面向现代浏览器，核心代码不依赖操作系统：

| 平台 | 推荐浏览器 | 说明 |
| --- | --- | --- |
| Windows 10/11 | Chrome、Edge、Firefox | 直接双击 `index.html` 或运行 `start-windows.bat` |
| macOS | Safari、Chrome、Firefox | 直接双击，或运行 `start-mac.command` |
| Linux | Chrome、Firefox | 直接打开，或运行 `start-linux.sh` |
| 手机/平板 | iOS Safari、Android Chrome | 响应式布局，指板可横向滑动 |

建议使用 Chrome / Edge 100+、Firefox 100+、Safari 15.4+。旧版浏览器可能缺少部分音频或视觉效果，但读谱、答题与提示功能不依赖外部服务。

> 如果通过 `file://` 打开时浏览器禁用了本地存储，练习设置可能无法保存；应用仍可正常练习。使用 GitHub Pages 或本地静态服务器可获得最稳定的体验。

## 功能

- **随机出题**：按当前范围生成唯一音高题库，洗牌后逐题出现，组内不连续重复。
- **三种范围**：0–3 品、0–5 品、0–12 品；自然音 / 加入升号两种题库。
- **指板作答**：点击任意弦与品；答对变绿，答错显示你点到的音。
- **提示**：谱面音、实际发音、推荐弦品、全部同音异位；指板金圈同步高亮。
- **同音异位回顾**：答对后标出该音在 12 品内的所有按法。
- **统计**：本组完成、无提示连对、首次答对率。
- **试听**：Web Audio 合成拨弦音，按实际音高播放。
- **移动端**：固定弦序栏、横向滑动指板、提示后自动定位到推荐品位。

## 使用说明

- [详细使用说明（PDF，23 页）](docs/使用说明.pdf)
- [详细使用说明（网页版）](docs/使用说明.html)
- 快速上手：继续阅读本文件下方的快捷键与记谱说明即可。

## 快捷键

| 按键 | 功能 |
| --- | --- |
| `H` | 看提示 |
| `P` | 试听当前音 |
| `空格` | 下一题 |

## 记谱与调弦

- 标准调弦：六弦到一弦 **E A D G B E**。
- 吉他是移调乐器：记谱比实际发音**高八度**，例如谱面 C4 实际发出 C3。
- 指板图 1 弦（高音 E）在最上方，6 弦（低音 E）在最下方。
- 指板与同音异位均画到第 12 品。
- 升号题库只使用 ♯ 拼写，不生成降号异名。

## 文件结构

```text
classical-guitar-fretboard-trainer/
├─ index.html                  应用入口
├─ styles.css                  样式与响应式布局
├─ app.js                      音高映射、SVG、题库、交互、音频
├─ README.md                   本文件
├─ LICENSE                     MIT 许可证
├─ start-windows.bat           Windows 启动脚本
├─ start-mac.command           macOS 启动脚本
├─ start-linux.sh              Linux 启动脚本
├─ preview.png                 主界面截图
├─ preview-hint.png            提示状态截图
├─ .gitignore                  本地归档与系统文件忽略规则
├─ .gitattributes              跨平台换行与二进制文件规则
├─ .nojekyll                   GitHub Pages 静态站点标记
├─ robots.txt
└─ docs/
   ├─ 使用说明.pdf             详细使用说明
   ├─ 使用说明.html            详细使用说明网页版
   └─ images/                  说明文档插图
```

## 自定义

`app.js` 顶部有主要参数：

- `STRINGS`：各弦空弦的记谱 MIDI 音高与显示名，可适配其他调弦。
- `MAX_FRET`：指板绘制与同音异位计算上限，默认 12。
- `STAFF` / `FB`：五线谱与指板的 SVG 几何参数。

修改前请备份整个目录；改完请在桌面和手机宽度各测试出题、提示、答对、答错和换题。

## 已知范围

- 指板只画到第 12 品。
- 统计只在当前页面会话累计，刷新后归零。
- 推荐把位按“品位数字最小”选择，不代表教师指定的乐句指法。
- 主要交互依赖鼠标或触屏，未针对屏幕阅读器做完整指板键盘导航。

## 开发

没有构建步骤。修改源文件后刷新浏览器即可；发布前建议检查：

```bash
python -m http.server 8000
```

然后分别用桌面宽度和手机宽度测试一次。

## License

MIT License. See [LICENSE](LICENSE).
