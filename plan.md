# rujing-tang 实施计划

目标：做一个关于唐文治（1865 至 1954）的互动网页长卷，部署到 `wenzhi.luvch1nabest.me`，供比赛评委浏览。

## 设计决定

- 底色：暖纸色 `#f5f4ed`，卡片 `#faf9f5`，文字 `#141413`，次级文字 `#3d3d3a`。
- 强调色：交大校徽红 `#c92b2f`，面积控制在整页 5% 以内。
- 字体：中文宋体类（Noto Serif SC），不用楷体。
- 只做浅色纸底，不做深色模式。
- 全页不出现破折号。
- 长卷交互：页面纵向滚动时画心固定，画面向右平移（GSAP ScrollTrigger）。
- 尊重 `prefers-reduced-motion`：开启时改为普通的纵向排版。

## 全局约束

- 纯静态页面，由 GitHub Pages 托管，不需要构建步骤。
- 文件：`index.html`、`styles.css`、`scroll.js`、`CNAME`、`.nojekyll`、`README.md`、`LICENSE`。
- GSAP 从 CDN 加载，不引入 npm 依赖。
- 史料先查实再写进页面，每个事实附来源。
- 不署个人名字。

## 任务

### Task 1: 调研与骨架

- 史料调研：唐文治生平年表、名言、与交大的关系，写成 `content.md`，每个事实附来源。
- 搭建页面骨架：`index.html`、`styles.css`、`CNAME`（内容 `wenzhi.luvch1nabest.me`）、`.nojekyll`、`README.md`、`LICENSE`（MIT）。配色、字体、页头页脚。

### Task 2: 长卷交互与内容排版

- 新建 `scroll.js`（ES module），用 GSAP ScrollTrigger 实现纵向滚动时画心固定、画面横向平移。
- 把 `content.md` 的章节填进长卷面板，完成排版。
- 尊重 `prefers-reduced-motion`：开启时不固定、不横向，面板纵向依次排列。
- GSAP 从 CDN 加载（jsDelivr）。

### Task 3: 部署与线上验证

- 推送到 GitHub，开启 GitHub Pages（从 main 分支根目录发布）。
- 在 Cloudflare 添加 `wenzhi` 的 CNAME 记录指向 `donald-trump86.github.io`（需用户提供 Cloudflare API Token 或由用户自行添加）。
- 线上验证 `https://wenzhi.luvch1nabest.me` 可访问。
