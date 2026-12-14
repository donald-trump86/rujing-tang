# 唐文治 · 交通大学老校长生平长卷

一个纯静态互动网页，以横向展卷形式讲述交通大学老校长唐文治（1865–1954）的生平与精神传承：卷上「经世变法」、卷中「执掌交大」、卷下「守道国专」、尾声「思源文治」（西安交通大学传承），配以 1930 年代黑白朱砂木刻风格意象图、公版历史档案影像、四字校训方印盖章、抗战西迁水陆行舟图、西安交大传承切换、8 题「展卷问学」史料问答、「我的第一等」竖版朱印书签卡生成器、默认静音古琴配乐与央视网官方纪录片外链。

网页部署于 GitHub Pages，线上地址为 <https://wenzhi.luvch1nabest.me>。全部运行时字体、脚本与音频均本地托管，国内网络直连无第三方 CDN 阻塞。

## 目录结构

- `index.html`：页面结构，含悬浮顶栏（古琴开关、问学直达与卷目抽屉）、四幕十二章正文、四字校训印鉴、西迁水陆交互 SVG、西安交通大学「渭水文治」传承切换、「展卷问学」问答与「我的第一等」朱印书签工坊、央视网官方纪录片外链、折叠史料来源（S1–S19）、版权与 AI 辅助创作说明及图录灯箱。
- `styles.css`：本地 `@font-face` 子集字体、暖宣纸色系、木刻版画正片叠底纸纹融合、桌面横向展卷、窄高屏适配与移动端纵向布局。
- `scroll.js`：桌面端以本地 Lenis + GSAP ScrollTrigger 驱动横向展卷、差异化章节动效（开卷逐字显墨、版画横展揭幕、老照微倾落台、碑帖四句落墨、西迁小舟沿江航行、方印盖章回弹）与精准对齐的底部年表尺；内置默认静音古琴配乐、Web Audio 交互微音效、8 题史料问答与 Canvas 书签卡导出，并尊重 `prefers-reduced-motion`。
- `assets/`：
  - 主题徽章：`favicon.svg`、`favicon-32x32.png`、`apple-touch-icon.png`
  - 图像：7 幅 1930 年代黑白朱砂木刻版画意象图与 2 幅公版历史档案影像
  - `fonts/`：按本站实际用字裁剪的思源宋体（Noto Serif SC）与 Cormorant Garamond 本地 WOFF2 子集字体
  - `vendor/`：本地托管的 Lenis 1.3.30 与 GSAP 3.15.1 / ScrollTrigger
  - `audio/`：默认静音、按需加载的古琴独奏《阳关三叠》MP3
- `content.md`：全部十二章的核实文字底稿、官方纪录片清单与来源编号（S1–S19）。
- `CNAME`、`.nojekyll`：GitHub Pages 自定义域名与静态发布配置。

## 本地预览

不需要任何构建依赖，在仓库目录运行：

```bash
python3 -m http.server 8765 --directory .
```

随后在浏览器打开 <http://127.0.0.1:8765/>。

## 内容、影像、音乐与开源许可

- **史料出处**：全卷各章均标注来源编号（S1–S19，涵盖上海交通大学、西安交通大学官网与档案馆、中国社科院近代史所、无锡市档案史志馆等），完整链接见页面卷尾折叠栏及 `content.md`。
- **官方纪录片**：页面卷尾以外链形式收录中央广播电视总台央视网（`tv.cctv.com`）4 部相关纪录片官方播放页，不托管本地视频文件。
- **图像版权**：第 5 章蔡元培像与第 10 章 1947 年交大「文治堂」奠基留影取自 Wikimedia Commons 公版历史档案；其余 7 幅木刻版画为依据史料场景生成的 AI 艺术意象。
- **背景音乐**：《阳关三叠》（1867 年《琴学入门》公版古谱），古琴演奏与录音为 Charles R Tsua（Wikimedia Commons 用户 CharlieHuang，2013 年自录），取自 [File:Guqin-Yangguan Sandie.ogg](https://commons.wikimedia.org/wiki/File:Guqin-Yangguan_Sandie.ogg)，遵循 [CC BY-SA 3.0 Unported](https://creativecommons.org/licenses/by-sa/3.0/deed.en) 许可协议，本站转为 MP3 格式本地托管。
- **字体与代码许可**：思源宋体（Noto Serif SC）与 Cormorant Garamond 遵循 SIL OFL 1.1；项目代码采用 MIT 许可，见 `LICENSE`。
