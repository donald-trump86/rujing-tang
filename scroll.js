// 茹经堂长卷交互：
// 1. 桌面端采用 Lenis 平滑阻尼滚动与 GSAP ScrollTrigger 同步驱动横向展卷与克制视差；
// 2. 移动端或开启「减少动态效果」时保持安静纵向书册排版；
// 3. 包含四字校训印鉴、西迁足迹交互图、卷目抽屉、年表刻度跳转、史料定位展开与图录鉴赏灯箱。

const stage = document.querySelector("#scroll-stage");
const track = document.querySelector("#scroll-track");
const progressBar = document.querySelector("#scroll-progress");
const chronicleFill = document.querySelector("#chronicle-fill");
const readoutAct = document.querySelector("#readout-act");
const readoutTitle = document.querySelector("#readout-title");

const panels = Array.from(document.querySelectorAll(".panel[id]"));
const stopButtons = Array.from(document.querySelectorAll(".stop-btn[data-jump]"));
const tocButtons = Array.from(document.querySelectorAll(".toc-item[data-jump]"));

// ============================================================================
// 一、四字校训印鉴交互（1910 年，释义据 S1）
// ============================================================================

const MOTTO_DATA = {
  qin: {
    char: "勤",
    meaning: "「学生若不能勤，将无法生存于世。」以勤奋治学为立身之本，功课严密，日积月累。",
  },
  jian: {
    char: "俭",
    meaning: "「俭以养廉，则为立品之始基。」厉行朴素节俭，以清廉克己涵养端方人格。",
  },
  jing: {
    char: "敬",
    meaning: "「尊重客观，敬亲、敬师；今日敬学，他日敬业。」涵养敬畏之心，敬事而信，矢志不移。",
  },
  xin: {
    char: "信",
    meaning: "「交际之道，信用为第一义，信用一失，此身难以立于社会天地之间。」立信于人，守约笃行。",
  },
};

function initMottoWidget() {
  const buttons = Array.from(document.querySelectorAll(".seal-btn[data-motto]"));
  const charEl = document.querySelector("#motto-char");
  const meaningEl = document.querySelector("#motto-meaning");
  if (!buttons.length || !charEl || !meaningEl) return;

  function selectMotto(key) {
    const item = MOTTO_DATA[key];
    if (!item) return;
    buttons.forEach((btn) => {
      const active = btn.dataset.motto === key;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
    });
    charEl.textContent = item.char;
    meaningEl.textContent = item.meaning;
  }

  buttons.forEach((btn) => {
    btn.addEventListener("click", () => selectMotto(btn.dataset.motto));
  });
}

// ============================================================================
// 二、1937 至 1938 西迁足迹交互图（史实据 S11）
// ============================================================================

const MIGRATION_STOPS = {
  wuxi: {
    date: "1937.10 至 1937.11.04",
    place: "无锡许巷 · 三舟启程",
    desc: "10 月唐文治先带师生暂避城南许巷续课；11 月 4 日师生及家属租三条木船离开无锡，踏上烽火内迁之路。",
  },
  zhenjiang: {
    date: "1937.11",
    place: "镇江转进",
    desc: "三条木船沿江南水道离锡经镇江入长江，携书箱典籍辗转西行，战火之中不废诵读。",
  },
  hankou: {
    date: "1937.11 至 1937.12",
    place: "汉口 · 长沙",
    desc: "师生溯江西上经汉口南抵长沙，一路历经兵燹与冬寒，始终护持国专师资与书卷西迁。",
  },
  xiangxiang: {
    date: "1937.12.25 至 1938.01",
    place: "湘乡铜钿湾复课",
    desc: "12 月 25 日抵湖南湘乡铜钿湾租舍复课；1938 年 1 月 8 日叶长青教授建言暂时解散，先生卒力挽危局维系弦歌。",
  },
  guilin: {
    date: "1938.02.19 至 1938.06",
    place: "桂林穿山弦歌",
    desc: "应广西省政府之邀于 2 月 19 日抵桂林，3 月 21 日迁入穿山校舍复课，增设国防地理与抗战史料等课程。",
  },
  shanghai: {
    date: "1938.06.28 至 1938.07.10",
    place: "托校返沪",
    desc: "先生年逾古稀且双目几近失明，辞去校长并将桂林校务托付教务主任冯振，6 月 28 日离桂，7 月 10 日抵沪，次年在沪孤岛复校。",
  },
};

function initMigrationMap() {
  const nodes = Array.from(document.querySelectorAll(".route-node[data-stop]"));
  const dateEl = document.querySelector("#route-date");
  const placeEl = document.querySelector("#route-place");
  const descEl = document.querySelector("#route-desc");
  if (!nodes.length || !dateEl || !placeEl || !descEl) return;

  function selectStop(key) {
    const info = MIGRATION_STOPS[key];
    if (!info) return;
    nodes.forEach((n) => {
      n.classList.toggle("is-active", n.dataset.stop === key);
    });
    dateEl.textContent = info.date;
    placeEl.textContent = info.place;
    descEl.textContent = info.desc;
  }

  nodes.forEach((node) => {
    node.addEventListener("click", () => selectStop(node.dataset.stop));
    node.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        selectStop(node.dataset.stop);
      }
    });
  });
}

// ============================================================================
// 三、目录抽屉与图录放大灯箱
// ============================================================================

let activeController = null;

function initTocDrawer() {
  const drawer = document.querySelector("#toc-drawer");
  const toggleBtn = document.querySelector("#toc-toggle");
  if (!drawer || !toggleBtn) return null;

  const closeTriggers = drawer.querySelectorAll("[data-toc-close]");

  function openDrawer() {
    drawer.hidden = false;
    toggleBtn.setAttribute("aria-expanded", "true");
    if (activeController && activeController.lenis) {
      activeController.lenis.stop();
    }
    const closeBtn = drawer.querySelector(".icon-close");
    if (closeBtn) closeBtn.focus();
  }

  function closeDrawer() {
    if (drawer.hidden) return;
    drawer.hidden = true;
    toggleBtn.setAttribute("aria-expanded", "false");
    if (activeController && activeController.lenis) {
      activeController.lenis.start();
    }
    toggleBtn.focus();
  }

  toggleBtn.addEventListener("click", () => {
    if (drawer.hidden) openDrawer();
    else closeDrawer();
  });

  closeTriggers.forEach((el) => el.addEventListener("click", closeDrawer));

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !drawer.hidden) {
      closeDrawer();
    }
  });

  return { openDrawer, closeDrawer };
}

function initLightbox() {
  const dialog = document.querySelector("#lightbox");
  const img = document.querySelector("#lightbox-img");
  const caption = document.querySelector("#lightbox-caption");
  const closeBtn = document.querySelector("#lightbox-close");
  if (!dialog || !img || !caption || !closeBtn) return;

  const figures = document.querySelectorAll("[data-lightbox-src]");

  function closeLightbox() {
    if (dialog.open) dialog.close();
  }

  figures.forEach((fig) => {
    fig.setAttribute("tabindex", "0");
    fig.setAttribute("role", "button");
    const open = () => {
      const src = fig.dataset.lightboxSrc;
      const cap = fig.dataset.lightboxCaption || "";
      const innerImg = fig.querySelector("img");
      img.src = src;
      img.alt = innerImg ? innerImg.alt : "";
      caption.textContent = cap;
      if (activeController && activeController.lenis) {
        activeController.lenis.stop();
      }
      dialog.showModal();
    };
    fig.addEventListener("click", open);
    fig.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        open();
      }
    });
  });

  closeBtn.addEventListener("click", closeLightbox);
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) closeLightbox();
  });
  dialog.addEventListener("close", () => {
    if (activeController && activeController.lenis) {
      activeController.lenis.start();
    }
  });
}

// ============================================================================
// 四、阅读状态指示与平滑导航
// ============================================================================

let currentPanelId = "cover";

function updateActiveUI(panelId) {
  if (!panelId || panelId === currentPanelId) return;
  currentPanelId = panelId;

  const panel = document.getElementById(panelId);
  if (panel && readoutAct && readoutTitle) {
    readoutAct.textContent = panel.dataset.act || "长卷";
    readoutTitle.textContent = panel.dataset.label || "茹经堂";
  }

  // 若落在幕间题记，匹配紧邻的下一章刻度或保持高亮
  const mapActToStop = { "act-1": "ch1", "act-2": "ch3", "act-3": "ch7" };
  const stopId = mapActToStop[panelId] || panelId;

  stopButtons.forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.jump === stopId);
  });

  tocButtons.forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.jump === stopId);
  });
}

function updateProgressIndicators(ratio) {
  const clamped = Math.max(0, Math.min(1, ratio));
  if (progressBar) {
    progressBar.style.transform = `scaleX(${clamped})`;
  }
  if (chronicleFill) {
    chronicleFill.style.transform = `scaleX(${clamped})`;
  }
}

function scrollToPanel(panelId, drawerApi) {
  const target = document.getElementById(panelId);
  if (!target) return;

  if (drawerApi) drawerApi.closeDrawer();

  if (activeController && activeController.scrollToElement) {
    activeController.scrollToElement(target);
    return;
  }

  const topbarHeight = 56;
  const targetTop = target.getBoundingClientRect().top + window.scrollY - topbarHeight;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({
    top: Math.max(0, targetTop),
    behavior: reduced ? "auto" : "smooth",
  });
}

function initJumpControls(drawerApi) {
  document.querySelectorAll("[data-jump]").forEach((el) => {
    el.addEventListener("click", (event) => {
      const id = el.dataset.jump;
      if (!id) return;
      event.preventDefault();
      scrollToPanel(id, drawerApi);
    });
  });

  // 正文史料编号点击：自动滚至卷尾、展开史料折叠栏并高亮对应条款
  const sourcesDisclosure = document.querySelector("#sources-disclosure");
  document.querySelectorAll("[data-source]").forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      const srcId = link.dataset.source;
      if (sourcesDisclosure) sourcesDisclosure.open = true;
      scrollToPanel("sources", drawerApi);

      window.setTimeout(() => {
        document.querySelectorAll(".sources-list li.is-highlighted").forEach((li) => {
          li.classList.remove("is-highlighted");
        });
        const item = document.getElementById(srcId);
        if (item) {
          item.classList.add("is-highlighted");
          item.scrollIntoView({ block: "nearest", behavior: "smooth" });
        }
      }, 450);
    });
  });
}

// ============================================================================
// 五、横向长卷引擎（Lenis + GSAP ScrollTrigger）与纵向阅读追踪
// ============================================================================

function enableHorizontalEngine() {
  const gsap = window.gsap;
  const ScrollTrigger = window.ScrollTrigger;
  gsap.registerPlugin(ScrollTrigger);

  document.documentElement.classList.add("has-horizontal");

  let lenis = null;
  let tickHandler = null;

  if (window.Lenis) {
    lenis = new window.Lenis({
      lerp: 0.085,
      smoothWheel: true,
      wheelMultiplier: 0.95,
      gestureOrientation: "both",
      prevent: (node) => Boolean(node.closest(".disclosure-body, .toc-list, dialog[open]")),
    });
    lenis.on("scroll", ScrollTrigger.update);
    tickHandler = (time) => lenis.raf(time * 1000);
    gsap.ticker.add(tickHandler);
    gsap.ticker.lagSmoothing(0);
  }

  const getDistance = () => Math.max(0, track.scrollWidth - stage.clientWidth);

  const ctx = gsap.context(() => {
    // 卷首克制入场（仅一次）
    gsap.from(".cover-vertical-col, .cover-meta, .cover-acts, .cover-cue", {
      opacity: 0,
      y: 14,
      duration: 0.55,
      stagger: 0.07,
      ease: "power2.out",
      clearProps: "opacity,transform",
    });

    gsap.from(".cover-art", {
      opacity: 0,
      y: 16,
      duration: 0.65,
      delay: 0.12,
      ease: "power2.out",
      clearProps: "opacity,transform",
    });

    // 主横向平移驱动
    const horizontalTween = gsap.to(track, {
      x: () => -getDistance(),
      ease: "none",
      scrollTrigger: {
        trigger: stage,
        start: "top top",
        pin: true,
        scrub: lenis ? true : 0.6,
        anticipatePin: 1,
        end: () => `+=${getDistance()}`,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          updateProgressIndicators(self.progress);

          const dist = getDistance();
          const currentX = self.progress * dist + stage.clientWidth * 0.42;
          let active = panels[0];
          for (const panel of panels) {
            if (panel.offsetLeft <= currentX) {
              active = panel;
            } else {
              break;
            }
          }
          if (active) updateActiveUI(active.id);
        },
      },
    });

    // 各章节正文块克制显影（进入视野一次定格）
    panels.slice(1).forEach((panel) => {
      const targets = panel.querySelectorAll(
        ".act-inner, .chapter-main, .side-column, .motto-widget, .monument-quote-col, .route-widget, .colophon-inner"
      );
      if (!targets.length) return;
      gsap.from(targets, {
        opacity: 0,
        y: 14,
        duration: 0.44,
        stagger: 0.08,
        ease: "power2.out",
        clearProps: "opacity,transform",
        scrollTrigger: {
          trigger: panel,
          containerAnimation: horizontalTween,
          start: "left 86%",
          once: true,
        },
      });
    });

    // 木刻版画温和景深微视差
    document.querySelectorAll(".spread-figure.art-woodblock img").forEach((img) => {
      const panel = img.closest(".panel");
      if (!panel) return;
      gsap.fromTo(
        img,
        { xPercent: -3.5, scale: 1.05 },
        {
          xPercent: 3.5,
          scale: 1.05,
          ease: "none",
          scrollTrigger: {
            trigger: panel,
            containerAnimation: horizontalTween,
            start: "left right",
            end: "right left",
            scrub: true,
          },
        }
      );
    });

    // 第九章西迁 SVG 路径随展卷顺滑描摹
    const routePath = document.querySelector("#migration-path");
    const ch9 = document.querySelector("#ch9");
    if (routePath && ch9 && typeof routePath.getTotalLength === "function") {
      const len = routePath.getTotalLength();
      gsap.set(routePath, { strokeDasharray: len, strokeDashoffset: len });
      gsap.to(routePath, {
        strokeDashoffset: 0,
        duration: 1.15,
        ease: "power2.out",
        scrollTrigger: {
          trigger: ch9,
          containerAnimation: horizontalTween,
          start: "left 72%",
          once: true,
        },
      });
    }

    // 保存跳转方法
    stage._horizontalTween = horizontalTween;
  }, stage);

  function scrollToElement(el) {
    const tween = stage._horizontalTween;
    if (!tween || !tween.scrollTrigger) return;
    const st = tween.scrollTrigger;
    const maxX = getDistance();
    if (maxX <= 0) return;

    const centeredX = el.offsetLeft - Math.max(0, (stage.clientWidth - el.offsetWidth) / 2);
    const clampedX = Math.max(0, Math.min(maxX, centeredX));
    const ratio = clampedX / maxX;
    const targetY = st.start + ratio * (st.end - st.start);

    if (lenis) {
      lenis.scrollTo(targetY, { duration: 1.05 });
    } else {
      window.scrollTo({ top: targetY, behavior: "smooth" });
    }
  }

  // 键盘左右方向键章节步进翻卷
  const navOrder = ["cover", "ch1", "ch2", "ch3", "ch4", "ch5", "ch6", "ch7", "ch8", "ch9", "ch10", "ch11", "sources"];
  function onKeyDown(event) {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const tag = document.activeElement ? document.activeElement.tagName : "";
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    const dialogOpen = Boolean(document.querySelector("dialog[open]"));
    const drawer = document.querySelector("#toc-drawer");
    if (dialogOpen || (drawer && !drawer.hidden)) return;

    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;

    const mapActToStop = { "act-1": "ch1", "act-2": "ch3", "act-3": "ch7" };
    const normalized = mapActToStop[currentPanelId] || currentPanelId;
    const idx = navOrder.indexOf(normalized);
    if (idx === -1) return;

    const nextIdx = event.key === "ArrowRight" ? Math.min(navOrder.length - 1, idx + 1) : Math.max(0, idx - 1);
    if (nextIdx === idx) return;

    event.preventDefault();
    const targetEl = document.getElementById(navOrder[nextIdx]);
    if (targetEl) scrollToElement(targetEl);
  }
  window.addEventListener("keydown", onKeyDown);

  return {
    lenis,
    scrollToElement,
    refresh() {
      ScrollTrigger.refresh();
      if (lenis) lenis.resize();
    },
    destroy() {
      window.removeEventListener("keydown", onKeyDown);
      ctx.revert();
      if (tickHandler) gsap.ticker.remove(tickHandler);
      if (lenis) lenis.destroy();
      delete stage._horizontalTween;
      document.documentElement.classList.remove("has-horizontal");
      gsap.set(track, { clearProps: "transform" });
      updateProgressIndicators(0);
    },
  };
}

function enableVerticalTracking() {
  function onScroll() {
    const docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    updateProgressIndicators(window.scrollY / docH);

    const anchorY = window.innerHeight * 0.35;
    let active = panels[0];
    for (const panel of panels) {
      if (panel.getBoundingClientRect().top <= anchorY) {
        active = panel;
      } else {
        break;
      }
    }
    if (active) updateActiveUI(active.id);
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  return {
    lenis: null,
    scrollToElement: null,
    refresh() {},
    destroy() {
      window.removeEventListener("scroll", onScroll);
    },
  };
}

// ============================================================================
// 六、初始化入口与响应式切换
// ============================================================================

if (stage && track) {
  initMottoWidget();
  initMigrationMap();
  const drawerApi = initTocDrawer();
  initLightbox();
  initJumpControls(drawerApi);

  const desktopQuery = window.matchMedia("(min-width: 960px)");
  const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

  let mode = null;

  function setup() {
    const wantHorizontal =
      Boolean(window.gsap && window.ScrollTrigger) &&
      desktopQuery.matches &&
      !motionQuery.matches;

    const targetMode = wantHorizontal ? "horizontal" : "vertical";
    if (targetMode === mode) return;

    if (activeController) {
      activeController.destroy();
      activeController = null;
    }

    mode = targetMode;
    activeController = wantHorizontal ? enableHorizontalEngine() : enableVerticalTracking();
  }

  setup();
  desktopQuery.addEventListener("change", setup);
  motionQuery.addEventListener("change", setup);

  // 字体或图片加载后刷新 ScrollTrigger 测量，避免横向距离误差
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      if (activeController) activeController.refresh();
    });
  }
  window.addEventListener("load", () => {
    if (activeController) activeController.refresh();
  });
}
