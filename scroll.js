// 唐文治生平长卷交互与双向动效引擎：
// 1. 桌面端由 Lenis 平滑阻尼滚动与 GSAP ScrollTrigger 同步驱动横向展卷、视差与双向可逆入场/退场动效；
// 2. 移动端或窄屏在允许动态效果时启用纵向双向动效；开启「减少动态效果」时保持零动效安静纵向排版；
// 3. 包含四字校训印鉴、西迁足迹双向描摹交互图、XJTU 薪火传承切换、卷目抽屉、精准同步年表尺与灯箱鉴赏。

const stage = document.querySelector("#scroll-stage");
const track = document.querySelector("#scroll-track");
const progressBar = document.querySelector("#scroll-progress");
const chronicleFill = document.querySelector("#chronicle-fill");
const readoutAct = document.querySelector("#readout-act");
const readoutTitle = document.querySelector("#readout-title");

const panels = Array.from(document.querySelectorAll(".panel[id]"));
const stopButtons = Array.from(document.querySelectorAll(".stop-btn[data-jump]"));
const tocButtons = Array.from(document.querySelectorAll(".toc-item[data-jump]"));

const ACT_TO_STOP = { "act-1": "ch1", "act-2": "ch3", "act-3": "ch7", "act-4": "ch12" };

function swapContentWithFade(container, updateFn) {
  container.classList.add("is-switching");
  window.setTimeout(() => {
    updateFn();
    container.classList.remove("is-switching");
  }, 110);
}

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
  const detailEl = document.querySelector("#motto-detail");
  const charEl = document.querySelector("#motto-char");
  const meaningEl = document.querySelector("#motto-meaning");
  if (!buttons.length || !detailEl || !charEl || !meaningEl) return;

  let currentKey = "qin";

  function selectMotto(key) {
    if (key === currentKey) return;
    const item = MOTTO_DATA[key];
    if (!item) return;
    currentKey = key;
    buttons.forEach((btn) => {
      const active = btn.dataset.motto === key;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
    });
    swapContentWithFade(detailEl, () => {
      charEl.textContent = item.char;
      meaningEl.textContent = item.meaning;
    });
  }

  buttons.forEach((btn) => {
    btn.addEventListener("click", () => selectMotto(btn.dataset.motto));
  });
}

// ============================================================================
// 二、1937–1938 西迁路线交互图（史实据 S11）
// ============================================================================

const MIGRATION_STOPS = {
  wuxi: {
    date: "1937.10–1937.11.04",
    place: "无锡许巷 · 三舟启程",
    desc: "10 月唐文治先带师生暂避城南许巷续课；11 月 4 日师生与家属租下三条木船离开无锡，踏上内迁之路。",
  },
  zhenjiang: {
    date: "1937.11",
    place: "镇江转进",
    desc: "三条木船沿江南水道离锡，经镇江转入长江，师生携书箱典籍一路西行，沿途不废诵读。",
  },
  hankou: {
    date: "1937.11–1937.12",
    place: "汉口 · 长沙",
    desc: "师生溯江西上经汉口南下长沙，冒着冬寒与战火护持国专师资与书卷西迁。",
  },
  xiangxiang: {
    date: "1937.12.25–1938.01",
    place: "湘乡铜钿湾复课",
    desc: "12 月 25 日抵湖南湘乡铜钿湾租屋复课；1938 年 1 月 8 日叶长青教授建言暂时解散，唐文治力主续办维系弦歌。",
  },
  guilin: {
    date: "1938.02.19–1938.06",
    place: "桂林穿山复课",
    desc: "应广西省政府邀请于 2 月 19 日抵桂林，3 月 21 日搬入穿山校舍复课，增设国防地理与抗战史料课程。",
  },
  shanghai: {
    date: "1938.06.28–1938.07.10",
    place: "托校返沪",
    desc: "年逾古稀且双目几近失明的唐文治因病辞去校长，把桂林校务托付教务主任冯振，6 月 28 日离桂、7 月 10 日抵沪，次年在上海孤岛复校。",
  },
};

function initMigrationMap() {
  const nodes = Array.from(document.querySelectorAll(".route-node[data-stop]"));
  const cardEl = document.querySelector("#route-card");
  const dateEl = document.querySelector("#route-date");
  const placeEl = document.querySelector("#route-place");
  const descEl = document.querySelector("#route-desc");
  if (!nodes.length || !cardEl || !dateEl || !placeEl || !descEl) return;

  let currentStop = "wuxi";

  function selectStop(key) {
    if (key === currentStop) return;
    const info = MIGRATION_STOPS[key];
    if (!info) return;
    currentStop = key;
    nodes.forEach((n) => {
      n.classList.toggle("is-active", n.dataset.stop === key);
    });
    swapContentWithFade(cardEl, () => {
      dateEl.textContent = info.date;
      placeEl.textContent = info.place;
      descEl.textContent = info.desc;
    });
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
// 三、第十二章 XJTU 薪火传承切换模块（据西安交通大学官网 S16–S19）
// ============================================================================

const XJTU_TABS = {
  westward: {
    title: "向科学进军，扎根大西北",
    desc: "1956 年，交通大学主体响应国家布局由上海内迁西安，1959 年定名西安交通大学。2018 年 12 月开馆的交大西迁博物馆设「溯源、西迁、致远」三展厅，将南洋源流与西迁创业连成一脉。",
    linkText: "西安交通大学 · 交大西迁博物馆 ↗",
    href: "https://www.xjtu.edu.cn/tsda/jdxqbwg.htm",
  },
  motto16: {
    title: "精勤求学 · 敦笃励志 · 果毅力行 · 忠恕任事",
    desc: "唐文治早年手订「勤、俭、敬、信」四字校训，后于 1933 年演进为「精勤、敦笃、果毅、忠恕」，1937 年扩充为十六字校训。2005 年 4 月 4 日，西安交通大学正式恢复启用这十六字校训。",
    linkText: "西安交通大学 · 校训文献 ↗",
    href: "https://www.xjtu.edu.cn/info/1024/1007.htm",
  },
  college: {
    title: "兴庆校区西南角 · 文治书院",
    desc: "2007 年，西安交通大学成立以唐文治命名的文治书院，现有机械、能动、人居、化工、材料、航天等专业本科生 2600 余名，秉承「欲成第一等学问、事业、人才，必先砥砺第一等品行」育人理念。",
    linkText: "西安交通大学 · 文治书院简介 ↗",
    href: "https://www.xjtu.edu.cn/bksy/wzsy.htm",
  },
};

function initXjtuTabs() {
  const buttons = Array.from(document.querySelectorAll(".xjtu-tab[data-xjtu]"));
  const panelEl = document.querySelector("#xjtu-tab-panel");
  const titleEl = document.querySelector("#xjtu-panel-title");
  const descEl = document.querySelector("#xjtu-panel-desc");
  const hrefEl = document.querySelector("#xjtu-panel-href");
  if (!buttons.length || !panelEl || !titleEl || !descEl || !hrefEl) return;

  let currentTab = "westward";

  function selectTab(key) {
    if (key === currentTab) return;
    const item = XJTU_TABS[key];
    if (!item) return;
    currentTab = key;
    buttons.forEach((btn) => {
      const active = btn.dataset.xjtu === key;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
    });
    swapContentWithFade(panelEl, () => {
      titleEl.textContent = item.title;
      descEl.textContent = item.desc;
      hrefEl.textContent = item.linkText;
      hrefEl.href = item.href;
    });
  }

  buttons.forEach((btn) => {
    btn.addEventListener("click", () => selectTab(btn.dataset.xjtu));
  });
}

// ============================================================================
// 四、目录抽屉与图录放大灯箱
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
// 五、阅读状态指示、精准年表标尺与平滑跳转
// ============================================================================

let currentPanelId = "cover";

function updateActiveUI(panelId) {
  if (!panelId || panelId === currentPanelId) return;
  currentPanelId = panelId;

  const panel = document.getElementById(panelId);
  if (panel && readoutAct && readoutTitle) {
    readoutAct.textContent = panel.dataset.act || "长卷";
    readoutTitle.textContent = panel.dataset.label || "唐文治";
  }

  const stopId = ACT_TO_STOP[panelId] || panelId;

  stopButtons.forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.jump === stopId);
  });

  tocButtons.forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.jump === stopId);
  });
}

function updateTopProgress(ratio) {
  const clamped = Math.max(0, Math.min(1, ratio));
  if (progressBar) {
    progressBar.style.transform = `scaleX(${clamped})`;
  }
}

function updateChronicleRail(ratio) {
  const clamped = Math.max(0, Math.min(1, ratio));
  if (chronicleFill) {
    chronicleFill.style.transform = `scaleX(${clamped})`;
  }
}

// 按实际各刻度对应面板居中位置做分段插值，使底部红线与每个圆点分毫不差对齐
function computeAlignedChronicleRatio(scrollX, maxX) {
  if (!stopButtons.length || maxX <= 0) return 0;
  const stopsCount = stopButtons.length;
  const positions = stopButtons.map((btn, idx) => {
    if (idx === 0) return 0;
    if (idx === stopsCount - 1) return maxX;
    const el = document.getElementById(btn.dataset.jump);
    if (!el) return (idx / (stopsCount - 1)) * maxX;
    const centered = el.offsetLeft - Math.max(0, (stage.clientWidth - el.offsetWidth) / 2);
    return Math.max(0, Math.min(maxX, centered));
  });

  for (let i = 0; i < stopsCount - 1; i++) {
    const a = positions[i];
    const b = positions[i + 1];
    if (scrollX <= b || i === stopsCount - 2) {
      const span = Math.max(1, b - a);
      const localT = Math.max(0, Math.min(1, (scrollX - a) / span));
      return (i + localT) / (stopsCount - 1);
    }
  }
  return 1;
}

function animateCounter(el, gsap) {
  const target = Number(el.dataset.countTo);
  if (!Number.isFinite(target)) return;
  const suffix = el.dataset.countSuffix || "";
  const useComma = el.dataset.countComma === "true";
  const obj = { val: 0 };

  gsap.killTweensOf(el);
  gsap.to(obj, {
    val: target,
    duration: 0.78,
    ease: "power2.out",
    onUpdate() {
      const n = Math.round(obj.val);
      el.textContent = (useComma ? n.toLocaleString("en-US") : String(n)) + suffix;
    },
  });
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
      }, 480);
    });
  });
}

// ============================================================================
// 六、横向长卷引擎（Lenis + GSAP ScrollTrigger，全链路双向可逆动效）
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
      lerp: 0.09,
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
    // 卷首初次开卷入场
    gsap.from(".cover-vertical-col, .cover-meta, .cover-acts, .cover-cue", {
      opacity: 0,
      y: 16,
      duration: 0.62,
      stagger: 0.08,
      ease: "power3.out",
      clearProps: "opacity,transform",
    });

    gsap.from(".cover-art", {
      opacity: 0,
      y: 18,
      duration: 0.72,
      delay: 0.12,
      ease: "power3.out",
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
        scrub: lenis ? true : 0.55,
        anticipatePin: 1,
        end: () => `+=${getDistance()}`,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          const dist = getDistance();
          const scrollX = self.progress * dist;

          updateTopProgress(self.progress);
          updateChronicleRail(computeAlignedChronicleRatio(scrollX, dist));

          const probeX = scrollX + stage.clientWidth * 0.48;
          let active = panels[0];
          for (const panel of panels) {
            if (panel.offsetLeft <= probeX) {
              active = panel;
            } else {
              break;
            }
          }
          if (active) updateActiveUI(active.id);
        },
      },
    });

    // 卷首离开与回滚归位的柔和视差（双向）
    const coverPanel = document.querySelector("#cover");
    if (coverPanel) {
      const coverArtImg = coverPanel.querySelector(".cover-art img");
      const coverVertical = coverPanel.querySelector(".cover-vertical-col");
      if (coverArtImg) {
        gsap.fromTo(
          coverArtImg,
          { xPercent: 0, scale: 1 },
          {
            xPercent: 6,
            scale: 1.05,
            ease: "none",
            scrollTrigger: {
              trigger: coverPanel,
              containerAnimation: horizontalTween,
              start: "left left",
              end: "right left",
              scrub: true,
            },
          }
        );
      }
      if (coverVertical) {
        gsap.fromTo(
          coverVertical,
          { y: 0 },
          {
            y: -22,
            ease: "none",
            scrollTrigger: {
              trigger: coverPanel,
              containerAnimation: horizontalTween,
              start: "left left",
              end: "right left",
              scrub: true,
            },
          }
        );
      }
    }

    // 幕间题记：背景大号水印漂移 + 朱砂竖线实时双向伸缩 + 文字双向进出
    document.querySelectorAll(".panel-act").forEach((actPanel) => {
      const watermark = actPanel.querySelector(".act-watermark");
      const rule = actPanel.querySelector(".act-rule");
      const textEls = actPanel.querySelectorAll(".act-kicker, .act-title, .act-years, .act-note");

      if (watermark) {
        gsap.fromTo(
          watermark,
          { x: 46, opacity: 0.4 },
          {
            x: -46,
            opacity: 1,
            ease: "none",
            scrollTrigger: {
              trigger: actPanel,
              containerAnimation: horizontalTween,
              start: "left right",
              end: "right left",
              scrub: true,
            },
          }
        );
      }

      if (rule) {
        gsap.fromTo(
          rule,
          { scaleY: 0 },
          {
            scaleY: 1,
            ease: "none",
            scrollTrigger: {
              trigger: actPanel,
              containerAnimation: horizontalTween,
              start: "left 88%",
              end: "left 40%",
              scrub: 0.35,
            },
          }
        );
      }

      if (textEls.length) {
        gsap.fromTo(
          textEls,
          { opacity: 0.08, y: 18 },
          {
            opacity: 1,
            y: 0,
            duration: 0.52,
            stagger: 0.07,
            ease: "power3.out",
            overwrite: "auto",
            scrollTrigger: {
              trigger: actPanel,
              containerAnimation: horizontalTween,
              start: "left 92%",
              end: "right 8%",
              toggleActions: "play reverse play reverse",
              fastScrollEnd: true,
            },
          }
        );
      }
    });

    // 各章节正文块与侧栏：双向可逆进出（往下滚与往回滚都有完整流畅动效）
    panels.slice(1).forEach((panel) => {
      if (panel.classList.contains("panel-act")) return;
      const targets = panel.querySelectorAll(
        ".chapter-head, .chapter-prose, .pull-quote, .side-column, .figure-stack, .archive-column, .motto-widget, .monument-quote-col, .route-widget, .doc-column, .colophon-inner"
      );
      if (!targets.length) return;

      gsap.fromTo(
        targets,
        { opacity: 0.08, y: 20 },
        {
          opacity: 1,
          y: 0,
          duration: 0.56,
          stagger: 0.075,
          ease: "power3.out",
          overwrite: "auto",
          scrollTrigger: {
            trigger: panel,
            containerAnimation: horizontalTween,
            start: "left 92%",
            end: "right 8%",
            toggleActions: "play reverse play reverse",
            fastScrollEnd: true,
            toggleClass: "is-in-view",
          },
        }
      );
    });

    // 卷尾官方纪录片卡片：双向错峰浮现
    const docItems = document.querySelectorAll("#sources .doc-list li");
    const sourcesPanel = document.querySelector("#sources");
    if (docItems.length && sourcesPanel) {
      gsap.fromTo(
        docItems,
        { opacity: 0.1, x: 18 },
        {
          opacity: 1,
          x: 0,
          duration: 0.48,
          stagger: 0.08,
          ease: "power2.out",
          overwrite: "auto",
          scrollTrigger: {
            trigger: sourcesPanel,
            containerAnimation: horizontalTween,
            start: "left 86%",
            end: "right 8%",
            toggleActions: "play reverse play reverse",
            fastScrollEnd: true,
          },
        }
      );
    }

    // 所有章节木刻版画：双向连续景深视差与温和推拉
    document.querySelectorAll(".spread-figure.art-woodblock img").forEach((img) => {
      const panel = img.closest(".panel");
      if (!panel) return;
      gsap.fromTo(
        img,
        { xPercent: -6, scale: 1.07 },
        {
          xPercent: 6,
          scale: 1.03,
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

    // 历史档案装裱相框：双向轻浮移视差
    document.querySelectorAll(".archival-mount").forEach((mount) => {
      const panel = mount.closest(".panel");
      if (!panel) return;
      gsap.fromTo(
        mount,
        { y: 14 },
        {
          y: -14,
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

    // 第八章「第一等品行」转折句：随滚动双向渐显推进
    const monumentTurn = document.querySelector("#ch8 .monument-turn");
    const ch8 = document.querySelector("#ch8");
    if (monumentTurn && ch8) {
      gsap.fromTo(
        monumentTurn,
        { opacity: 0.25, x: 18 },
        {
          opacity: 1,
          x: 0,
          ease: "none",
          scrollTrigger: {
            trigger: ch8,
            containerAnimation: horizontalTween,
            start: "left 85%",
            end: "left 36%",
            scrub: 0.4,
          },
        }
      );
    }

    // 第九章西迁 SVG 路线：改为连续 scrub 双向实时描摹（前进画线，回滚倒退收线）
    const routePath = document.querySelector("#migration-path");
    const routeNodes = document.querySelectorAll("#migration-svg .route-node");
    const ch9 = document.querySelector("#ch9");
    if (routePath && ch9 && typeof routePath.getTotalLength === "function") {
      const len = routePath.getTotalLength();
      gsap.set(routePath, { strokeDasharray: len, strokeDashoffset: len });
      gsap.to(routePath, {
        strokeDashoffset: 0,
        ease: "none",
        scrollTrigger: {
          trigger: ch9,
          containerAnimation: horizontalTween,
          start: "left 88%",
          end: "left 24%",
          scrub: 0.45,
        },
      });
    }
    if (routeNodes.length && ch9) {
      gsap.fromTo(
        routeNodes,
        { opacity: 0.15, scale: 0.72, transformOrigin: "center center" },
        {
          opacity: 1,
          scale: 1,
          duration: 0.42,
          stagger: 0.08,
          ease: "back.out(1.6)",
          overwrite: "auto",
          scrollTrigger: {
            trigger: ch9,
            containerAnimation: horizontalTween,
            start: "left 80%",
            end: "right 12%",
            toggleActions: "play reverse play reverse",
            fastScrollEnd: true,
          },
        }
      );
    }

    // 第三章、第六章关键史料数字：正向进入与回滚重入皆平滑计数
    document.querySelectorAll(".stat-strip").forEach((strip) => {
      const panel = strip.closest(".panel");
      const nums = Array.from(strip.querySelectorAll("[data-count-to]"));
      if (!panel || !nums.length) return;
      ScrollTrigger.create({
        trigger: panel,
        containerAnimation: horizontalTween,
        start: "left 84%",
        end: "right 14%",
        onEnter: () => nums.forEach((el) => animateCounter(el, gsap)),
        onEnterBack: () => nums.forEach((el) => animateCounter(el, gsap)),
      });
    });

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
      lenis.scrollTo(targetY, { duration: 1.0 });
    } else {
      window.scrollTo({ top: targetY, behavior: "smooth" });
    }
  }

  // 键盘左右方向键章节步进翻卷
  const navOrder = [
    "cover",
    "ch1",
    "ch2",
    "ch3",
    "ch4",
    "ch5",
    "ch6",
    "ch7",
    "ch8",
    "ch9",
    "ch10",
    "ch11",
    "ch12",
    "sources",
  ];
  function onKeyDown(event) {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const tag = document.activeElement ? document.activeElement.tagName : "";
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    const dialogOpen = Boolean(document.querySelector("dialog[open]"));
    const drawer = document.querySelector("#toc-drawer");
    if (dialogOpen || (drawer && !drawer.hidden)) return;

    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;

    const normalized = ACT_TO_STOP[currentPanelId] || currentPanelId;
    const idx = navOrder.indexOf(normalized);
    if (idx === -1) return;

    const nextIdx =
      event.key === "ArrowRight" ? Math.min(navOrder.length - 1, idx + 1) : Math.max(0, idx - 1);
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
      updateTopProgress(0);
      updateChronicleRail(0);
    },
  };
}

// ============================================================================
// 七、移动端 / 窄屏纵向引擎（允许动态效果时同样提供双向滚动动效）
// ============================================================================

function enableVerticalEngine(allowMotion) {
  let ctx = null;

  if (allowMotion && window.gsap && window.ScrollTrigger) {
    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;
    gsap.registerPlugin(ScrollTrigger);

    ctx = gsap.context(() => {
      panels.slice(1).forEach((panel) => {
        const targets = panel.querySelectorAll(
          ".act-inner, .chapter-head, .chapter-prose, .pull-quote, .side-column, .figure-stack, .archive-column, .motto-widget, .monument-quote-col, .route-widget, .doc-column, .colophon-inner"
        );
        if (!targets.length) return;
        gsap.fromTo(
          targets,
          { opacity: 0.1, y: 18 },
          {
            opacity: 1,
            y: 0,
            duration: 0.5,
            stagger: 0.06,
            ease: "power2.out",
            overwrite: "auto",
            scrollTrigger: {
              trigger: panel,
              start: "top 86%",
              end: "bottom 12%",
              toggleActions: "play reverse play reverse",
              fastScrollEnd: true,
              toggleClass: "is-in-view",
            },
          }
        );
      });

      const routePath = document.querySelector("#migration-path");
      const ch9 = document.querySelector("#ch9");
      if (routePath && ch9 && typeof routePath.getTotalLength === "function") {
        const len = routePath.getTotalLength();
        gsap.set(routePath, { strokeDasharray: len, strokeDashoffset: len });
        gsap.to(routePath, {
          strokeDashoffset: 0,
          ease: "none",
          scrollTrigger: {
            trigger: ch9,
            start: "top 75%",
            end: "center 40%",
            scrub: 0.4,
          },
        });
      }
    }, stage);
  }

  function onScroll() {
    const docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    updateTopProgress(window.scrollY / docH);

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
    refresh() {
      if (window.ScrollTrigger && ctx) window.ScrollTrigger.refresh();
    },
    destroy() {
      window.removeEventListener("scroll", onScroll);
      if (ctx) ctx.revert();
    },
  };
}

// ============================================================================
// 八、初始化入口与响应式切换
// ============================================================================

if (stage && track) {
  initMottoWidget();
  initMigrationMap();
  initXjtuTabs();
  const drawerApi = initTocDrawer();
  initLightbox();
  initJumpControls(drawerApi);

  const desktopQuery = window.matchMedia("(min-width: 960px)");
  const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

  let mode = null;

  function setup() {
    const allowMotion = !motionQuery.matches;
    const wantHorizontal =
      Boolean(window.gsap && window.ScrollTrigger) &&
      desktopQuery.matches &&
      allowMotion;

    const targetMode = wantHorizontal
      ? "horizontal"
      : allowMotion
        ? "vertical-motion"
        : "vertical-static";
    if (targetMode === mode) return;

    if (activeController) {
      activeController.destroy();
      activeController = null;
    }

    mode = targetMode;
    activeController = wantHorizontal
      ? enableHorizontalEngine()
      : enableVerticalEngine(allowMotion);
  }

  setup();
  desktopQuery.addEventListener("change", setup);
  motionQuery.addEventListener("change", setup);

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      if (activeController) activeController.refresh();
    });
  }
  window.addEventListener("load", () => {
    if (activeController) activeController.refresh();
  });
}
