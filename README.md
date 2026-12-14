# 唐文治 · 交通大学老校长生平长卷

一个纯静态互动数字展廊，以暖宣纸横向展卷形式讲述交通大学老校长唐文治（1865–1954）的生平与精神传承：卷上「经世变法」、卷中「执掌交大」、卷下「守道国专」、尾声「思源文治」（西安交通大学传承）与「展卷问学」互动展厅。全卷叠入冷压宣纸纤维肌理与四幕浅宣色温，配有 10 幅 1930 年代黑白朱砂木刻版画、2 幅公版历史档案影像、四层本地化中英文字体层级、6 枚「逛展集印」互动机关、8 题史料问答、「我的第一等」竖版毛笔朱印书签工坊、默认静音古琴配乐与央视网官方纪录片外链。

网页部署于 GitHub Pages，线上地址为 <https://wenzhi.luvch1nabest.me>。全部运行时字体、动效库与音频均本地托管，国内网络直连无第三方 CDN 阻塞。

## 目录结构

- `index.html`：页面结构，含悬浮顶栏（逛展集印册、古琴开关、问学直达与卷目抽屉）、四幕十二章展廊（精炼导语 + 折叠史料详述）、奏折八策、出洋札记、四字校训方印盖章、蔡元培三笺往还、老图书馆八万元筹款拆解、西迁水陆一键行舟图、孤岛拒签抉择、西安交大传承切换、8 题「展卷问学」与「我的第一等」书签工坊、央视网官方纪录片外链、折叠史料来源（S1–S19）、版权与 AI 辅助创作说明及图录灯箱。
- `styles.css`：本地 `@font-face` 四层字体（马善政毛笔楷书、霞鹜文楷、思源宋体、Cormorant Garamond）、宣纸帘纹正片叠底、四幕浅宣色温与淡墨意象底纹、桌面横向展卷、窄高屏适配与移动端纵向布局。
- `scroll.js`：本地 Lenis + GSAP ScrollTrigger 驱动横向展卷、差异化章节动效与精准年表尺；内置 6 枚逛展集印、默认静音古琴配乐与 Web Audio 微音效、一键沿江行舟演示、8 题问答与 Canvas 书签卡导出，并尊重 `prefers-reduced-motion`。
- `assets/`：
  - 主题徽章：`favicon.svg`、`favicon-32x32.png`、`apple-touch-icon.png`
  - 宣纸纹理：`paper-grain.webp`（无缝宣纸纤维与帘纹底图）
  - 图像：10 幅 1930 年代黑白朱砂木刻版画意象图与 2 幅公版历史档案影像
  - `fonts/`：按本站用字裁剪的 4 套本地 WOFF2 子集字体（`ma-shan-zheng-subset.woff2`、`zcool-xiaowei-subset.woff2`、`noto-serif-sc-subset.woff2`、`cormorant-garamond-subset.woff2`）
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
- **图像版权**：第 5 章蔡元培像与第 10 章 1947 年交大「文治堂」奠基留影取自 Wikimedia Commons 公版历史档案；其余 10 幅木刻版画为依据史料场景生成的 AI 艺术意象。
- **背景音乐**：《阳关三叠》（1867 年《琴学入门》公版古谱），古琴演奏与录音为 Charles R Tsua（Wikimedia Commons 用户 CharlieHuang，2013 年自录），取自 [File:Guqin-Yangguan Sandie.ogg](https://commons.wikimedia.org/wiki/File:Guqin-Yangguan_Sandie.ogg)，遵循 [CC BY-SA 3.0 Unported](https://creativecommons.org/licenses/by-sa/3.0/deed.en) 许可协议，本站转为 MP3 格式本地托管。
- **字体与代码许可**：马善政毛笔楷书（Ma Shan Zheng）、霞鹜文楷（LXGW WenKai）、思源宋体（Noto Serif SC）与 Cormorant Garamond 均遵循 SIL OFL 1.1；项目代码采用 MIT 许可，见 `LICENSE`。
