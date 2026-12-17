// 唐文治生平长卷交互与双向动效引擎：
// 1. 桌面端由本地 Lenis + GSAP ScrollTrigger 驱动横向展卷、差异化章节动效、背景淡墨视差与精准对齐年表尺；
// 2. 移动端或窄屏提供轻量纵向动效，开启「减少动态效果」时保持零动效安静纵向排版；
// 3. 包含默认静音古琴配乐与 Web Audio 微音效、6 枚逛展集印册、奏折八策、出洋札记、校训盖印、三笺往还、筹款拆解、西迁一键行舟、孤岛拒签、8 题展卷问学与可保存朱印书签卡。

const stage = document.querySelector("#scroll-stage");
const track = document.querySelector("#scroll-track");
const progressBar = document.querySelector("#scroll-progress");
const chronicleFill = document.querySelector("#chronicle-fill");
const readoutAct = document.querySelector("#readout-act");
const readoutTitle = document.querySelector("#readout-title");

const panels = Array.from(document.querySelectorAll(".panel[id]"));
const stopButtons = Array.from(document.querySelectorAll(".stop-btn[data-jump]"));
const tocButtons = Array.from(document.querySelectorAll(".toc-item[data-jump]"));
const actPillButtons = Array.from(document.querySelectorAll(".act-pill[data-act-theme]"));

const ACT_TO_STOP = { "act-1": "ch1", "act-2": "ch3", "act-3": "ch7", "act-4": "ch12" };

function swapContentWithFade(container, updateFn) {
  container.classList.add("is-switching");
  window.setTimeout(() => {
    updateFn();
    container.classList.remove("is-switching");
  }, 110);
}

// ============================================================================
// 一、默认静音古琴配乐（《阳关三叠》CC BY-SA 3.0）+ Web Audio 交互微音效
// ============================================================================

function initSoundSystem() {
  const audio = document.querySelector("#bgm-audio");
  const toggleBtn = document.querySelector("#audio-toggle");
  const labelEl = document.querySelector("#audio-label");
  if (!audio || !toggleBtn) {
    return { playSeal() {}, playChime() {} };
  }

  let enabled = false;
  let audioCtx = null;
  let fadeRaf = 0;

  function ensureCtx() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function fadeVolume(target, durationMs, onDone) {
    if (fadeRaf) window.cancelAnimationFrame(fadeRaf);
    const startVol = audio.volume;
    const startTime = performance.now();
    function step(now) {
      const t = Math.min(1, (now - startTime) / durationMs);
      audio.volume = Math.max(0, Math.min(1, startVol + (target - startVol) * t));
      if (t < 1) {
        fadeRaf = window.requestAnimationFrame(step);
      } else {
        fadeRaf = 0;
        if (onDone) onDone();
      }
    }
    fadeRaf = window.requestAnimationFrame(step);
  }

  function setUI(playing) {
    toggleBtn.classList.toggle("is-playing", playing);
    toggleBtn.setAttribute("aria-pressed", String(playing));
    if (labelEl) labelEl.textContent = playing ? "琴音" : "听琴";
  }

  toggleBtn.addEventListener("click", () => {
    if (!enabled) {
      enabled = true;
      audio.volume = 0;
      const playPromise = audio.play();
      setUI(true);
      ensureCtx();
      if (playPromise && typeof playPromise.then === "function") {
        playPromise
          .then(() => fadeVolume(0.32, 750))
          .catch(() => {
            enabled = false;
            setUI(false);
          });
      } else {
        fadeVolume(0.32, 750);
      }
    } else {
      enabled = false;
      setUI(false);
      fadeVolume(0, 320, () => {
        if (!enabled) audio.pause();
      });
    }
  });

  function playSeal() {
    if (!enabled) return;
    const ctx = ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(145, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.085);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.095);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  function playChime(isCorrect) {
    if (!enabled) return;
    const ctx = ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = isCorrect ? [587.33, 880] : [220];
    freqs.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + i * 0.07);
      gain.gain.setValueAtTime(0.001, now + i * 0.07);
      gain.gain.linearRampToValueAtTime(isCorrect ? 0.075 : 0.06, now + i * 0.07 + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + i * 0.07 + 0.52);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.07);
      osc.stop(now + i * 0.07 + 0.56);
    });
  }

  return { playSeal, playChime };
}

// ============================================================================
// 二、全卷逛展集印册（6 枚互动朱印）
// ============================================================================

const STAMP_LABELS = {
  memorial: "万言策",
  motto: "勤俭印",
  letters: "尚实印",
  migration: "三舟印",
  refusal: "骨气印",
  quiz: "问学印",
};

function initStampPassport(soundApi, cardApi) {
  const toggleBtn = document.querySelector("#passport-toggle");
  const popover = document.querySelector("#passport-popover");
  const countEl = document.querySelector("#passport-count");
  const popStatEl = document.querySelector("#passport-pop-stat");
  const toastEl = document.querySelector("#stamp-toast");
  const stampBtns = Array.from(document.querySelectorAll(".passport-stamp[data-stamp]"));
  if (!toggleBtn || !popover) {
    return { collect() {}, close() {} };
  }

  const total = Object.keys(STAMP_LABELS).length;
  const collected = new Set();
  let toastTimer = 0;

  try {
    const saved = JSON.parse(window.sessionStorage.getItem("rujing_stamps") || "[]");
    if (Array.isArray(saved)) saved.forEach((k) => { if (STAMP_LABELS[k]) collected.add(k); });
  } catch {
    // 无痕模式忽略 sessionStorage
  }

  function syncUI() {
    const n = collected.size;
    if (countEl) countEl.textContent = `${n}/${total}`;
    if (popStatEl) popStatEl.textContent = `${n} / ${total}`;
    toggleBtn.classList.toggle("has-stamps", n > 0);
    stampBtns.forEach((btn) => {
      btn.classList.toggle("is-collected", collected.has(btn.dataset.stamp));
    });
    if (cardApi && cardApi.setPassportCount) {
      cardApi.setPassportCount(n, total);
    }
  }

  function showToast(text) {
    if (!toastEl) return;
    toastEl.textContent = text;
    toastEl.hidden = false;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toastEl.hidden = true;
    }, 2600);
  }

  function close() {
    if (popover.hidden) return;
    popover.hidden = true;
    toggleBtn.setAttribute("aria-expanded", "false");
  }

  toggleBtn.addEventListener("click", (event) => {
    event.stopPropagation();
    const opening = popover.hidden;
    popover.hidden = !opening;
    toggleBtn.setAttribute("aria-expanded", String(opening));
  });

  document.addEventListener("click", (event) => {
    if (!popover.hidden && !popover.contains(event.target) && event.target !== toggleBtn) {
      close();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") close();
  });

  stampBtns.forEach((btn) => {
    btn.addEventListener("click", close);
  });

  syncUI();

  return {
    close,
    collect(key) {
      if (!STAMP_LABELS[key] || collected.has(key)) return;
      collected.add(key);
      try {
        window.sessionStorage.setItem("rujing_stamps", JSON.stringify(Array.from(collected)));
      } catch {
        // 忽略存储限制
      }
      syncUI();
      soundApi.playChime(true);
      const n = collected.size;
      const msg =
        n === total
          ? `六印集齐！已为你的「一等书签」解锁特别金红题跋`
          : `已收「${STAMP_LABELS[key]}」 · 集印 ${n}/${total}`;
      showToast(msg);
    },
  };
}

// ============================================================================
// 三、章节小机关：第 1 章奏折八策、第 2 章出洋札记、第 4 章校训印鉴、第 5/6 章信笺与筹款、第 10 章孤岛抉择
// ============================================================================

const MEMORIAL_EDICTS = [
  { title: "正人心", desc: "危局之中先立士风与民心，维系礼义廉耻，不因求变而丢掉做人根本。" },
  { title: "务刚断", desc: "朝政决断不可优柔观望，面对外患须当机立断、赏罚分明。" },
  { title: "奖气节", desc: "褒扬忠直敢言之士，斥退苟且阿谀之徒，使士大夫敢任天下事。" },
  { title: "正官常", desc: "整饬吏治、革除冗弊，官场清正方能上下一心推行新政。" },
  { title: "拔真才", desc: "破格选用通晓实务与新学的真才实学之士，不拘陈旧资历。" },
  { title: "改武科", desc: "革除弓箭石锁旧武科，改习近代兵学与新式操演以强国防。" },
  { title: "联邦交", desc: "明察国际情势、讲究外交谋略，不可闭目自守陷入孤立。" },
  { title: "塞漏卮", desc: "振兴实业、护持利权，堵住白银外流与通商失衡之缺口。" },
];

function initMemorialWidget(soundApi, passportApi) {
  const chips = Array.from(document.querySelectorAll("#memorial-chips .memorial-chip"));
  const readout = document.querySelector("#memorial-readout");
  if (!chips.length || !readout) return;

  chips.forEach((chip) => {
    chip.addEventListener("click", () => {
      const idx = Number(chip.dataset.edict) || 0;
      const item = MEMORIAL_EDICTS[idx];
      if (!item) return;
      chips.forEach((c) => {
        const active = c === chip;
        c.classList.toggle("is-active", active);
        c.setAttribute("aria-selected", String(active));
      });
      soundApi.playSeal();
      passportApi.collect("memorial");
      swapContentWithFade(readout, () => {
        readout.innerHTML = `<strong>${item.title}：</strong>${item.desc}`;
      });
    });
  });
}

const VOYAGE_NOTES = {
  uk: "1902 年 5 月随载振赴伦敦贺英王加冕，细访牛津大学，赞叹「名儒名相皆出其中」（S1）。",
  be: "在比利时逐项查考大学九门专科（政治、律例、格物、教术、医学、化学、矿学、电学、桥路工程）及学费、师资与考核（S15）。",
  book: "历时半年、行程八万里，归途顺访法、德、美、日，回国参与编撰《英轺日记》十二卷（S12）。",
};

function initVoyageWidget(soundApi) {
  const tabs = Array.from(document.querySelectorAll(".mini-tab[data-voyage]"));
  const readout = document.querySelector("#voyage-readout");
  if (!tabs.length || !readout) return;

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const key = tab.dataset.voyage;
      if (!VOYAGE_NOTES[key]) return;
      tabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle("is-active", active);
        t.setAttribute("aria-selected", String(active));
      });
      soundApi.playSeal();
      swapContentWithFade(readout, () => {
        readout.textContent = VOYAGE_NOTES[key];
      });
    });
  });
}

const MOTTO_DATA = {
  qin: {
    char: "勤",
    meaning: "据校史记述，先生释「勤」为：学生若不能勤，将无法生存于世。以勤奋治学为立身之本，功课严密，日积月累。",
  },
  jian: {
    char: "俭",
    meaning: "据校史记述，先生释「俭」为：俭以养廉，则为立品之始基。厉行朴素节俭，以清廉克己涵养端方人格。",
  },
  jing: {
    char: "敬",
    meaning: "据校史记述，先生释「敬」为：尊重客观，敬亲、敬师；今日敬学，他日敬业。涵养敬畏之心，敬事笃行。",
  },
  xin: {
    char: "信",
    meaning: "据校史记述，先生释「信」为：交际之道，信用为第一义，信用一失，此身难以立于社会天地之间。",
  },
};

function initMottoWidget(soundApi, passportApi) {
  const buttons = Array.from(document.querySelectorAll(".seal-btn[data-motto]"));
  const detailEl = document.querySelector("#motto-detail");
  const charEl = document.querySelector("#motto-char");
  const meaningEl = document.querySelector("#motto-meaning");
  if (!buttons.length || !detailEl || !charEl || !meaningEl) return;

  let currentKey = "qin";

  function selectMotto(key) {
    const item = MOTTO_DATA[key];
    if (!item) return;
    const targetBtn = buttons.find((b) => b.dataset.motto === key);
    if (targetBtn) {
      targetBtn.classList.remove("is-stamping");
      void targetBtn.offsetWidth;
      targetBtn.classList.add("is-stamping");
    }
    soundApi.playSeal();
    passportApi.collect("motto");
    if (key === currentKey) return;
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

const LETTER_DATA = {
  speech: {
    heading: "工业为最有价值的学问",
    text: "1916 年 12 月 11 日，即将出任北大校长的蔡元培来校讲演，直言路、电两科关乎国家交通尤为重要，并称赞交大筹建藏书楼与提倡体育之举（S1）。",
  },
  anniv: {
    heading: "成绩之优美，为举国学校所仰慕",
    text: "1917 年 4 月 26 日学校举行二十周年校庆，唐文治主持大会，蔡元培专程到贺，高度赞誉交大办学成绩居全国前列（S1、S5）。",
  },
  recruit: {
    heading: "两函托请代办北大在沪招生",
    text: "1917 年 5 月 25 日与 31 日，蔡元培两度致函唐文治，信任交大严整校风，郑重委托本校代办北京大学在上海的招生事宜（S5）。",
  },
};

const FUND_DATA = {
  ministry: "<strong>交通部官拨（3 万余元）：</strong>建楼预算约八万元，交通部拨款尚不足半数，余款全赖校长牵头筹措（S1）。",
  donor: "<strong>师生校友与社会募捐（5 万余元）：</strong>唐文治发《募捐启》并制定简章十二条，不到一年便集腋成裘补足缺口（S1）。",
  tang: "<strong>唐文治校长首捐（1,000 元）：</strong>二十周年校庆之际，先生自己先捐出一千元作表率，带动师生校友踊跃解囊（S1）。",
};

function initLettersAndFundWidgets(soundApi, passportApi) {
  const letterTabs = Array.from(document.querySelectorAll(".mini-tab[data-letter]"));
  const letterSlip = document.querySelector("#letter-slip");
  const letterHead = document.querySelector("#letter-heading");
  const letterText = document.querySelector("#letter-text");

  if (letterTabs.length && letterSlip && letterHead && letterText) {
    letterTabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        const item = LETTER_DATA[tab.dataset.letter];
        if (!item) return;
        letterTabs.forEach((t) => {
          const active = t === tab;
          t.classList.toggle("is-active", active);
          t.setAttribute("aria-selected", String(active));
        });
        soundApi.playSeal();
        passportApi.collect("letters");
        swapContentWithFade(letterSlip, () => {
          letterHead.textContent = item.heading;
          letterText.textContent = item.text;
        });
      });
    });
  }

  const fundSegs = Array.from(document.querySelectorAll(".fund-seg[data-fund]"));
  const fundNote = document.querySelector("#fund-note");
  if (fundSegs.length && fundNote) {
    fundSegs.forEach((seg) => {
      seg.addEventListener("click", () => {
        const html = FUND_DATA[seg.dataset.fund];
        if (!html) return;
        fundSegs.forEach((s) => {
          const active = s === seg;
          s.classList.toggle("is-active", active);
          s.setAttribute("aria-selected", String(active));
        });
        soundApi.playSeal();
        passportApi.collect("letters");
        swapContentWithFade(fundNote, () => {
          fundNote.innerHTML = html;
        });
      });
    });
  }
}

function initDilemmaWidget(soundApi, passportApi) {
  const card = document.querySelector("#dilemma-card");
  const refuseBtn = document.querySelector("#dilemma-refuse-btn");
  const altBtn = document.querySelector("#dilemma-alt-btn");
  const resultEl = document.querySelector("#dilemma-result");
  if (!card || !refuseBtn || !altBtn || !resultEl) return;

  refuseBtn.addEventListener("click", () => {
    card.classList.remove("is-stamped");
    void card.offsetWidth;
    card.classList.add("is-stamped");
    soundApi.playSeal();
    passportApi.collect("refusal");
    resultEl.hidden = false;
    resultEl.innerHTML =
      "<strong>先生原话：</strong>「行年七八十，此字可以不签矣！」此后以私塾名义办「国学专修馆」，生活再拮据亦不取敌伪分文（S11、S14）。";
  });

  altBtn.addEventListener("click", () => {
    soundApi.playSeal();
    resultEl.hidden = false;
    resultEl.textContent =
      "一旦签字登记，便等于为敌伪接管的伪交大背书。唐文治一生重廉节、尚骨气，宁可租借中学教室下午授课、忍饥守清贫，也绝不低头。点左侧「断然拒签」落章。";
  });
}

// ============================================================================
// 四、1937–1938 西迁水陆交互图与「一键重走西迁路」自动行舟（史实据 S11）
// ============================================================================

const MIGRATION_STOPS = {
  wuxi: {
    date: "1937.10–1937.11.04",
    place: "无锡许巷 · 三舟启程",
    desc: "10 月唐文治先带师生暂避城南许巷续课；11 月 4 日师生与家属租下三条木船离开无锡，踏上内迁之路。",
  },
  zhenjiang: {
    date: "1937.11",
    place: "镇江入江",
    desc: "三条木船沿江南水道离锡，经镇江转入长江，师生携书箱典籍一路溯江西上。",
  },
  hankou: {
    date: "1937.11–1937.12",
    place: "汉口转进",
    desc: "一行人逆江而上抵汉口，冒着冬寒与战火转赴湖南，护持无锡国专师资与书卷西迁。",
  },
  changsha: {
    date: "1937.12",
    place: "长沙南下",
    desc: "由汉口南下经长沙，沿湘江水陆兼程进入湘中腹地，沿途仍念念不忘复课。",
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
    desc: "年逾古稀且双目失明的唐文治因病辞去校长，把桂林校务托付教务主任冯振，6 月 28 日离桂、7 月 10 日抵沪，次年在上海孤岛复校。",
  },
};

const TOUR_ORDER = ["wuxi", "zhenjiang", "hankou", "changsha", "xiangxiang", "guilin"];

function initMigrationMap(soundApi, passportApi) {
  const nodes = Array.from(document.querySelectorAll(".route-node[data-stop]"));
  const cardEl = document.querySelector("#route-card");
  const dateEl = document.querySelector("#route-date");
  const placeEl = document.querySelector("#route-place");
  const descEl = document.querySelector("#route-desc");
  const routePath = document.querySelector("#migration-path");
  const boatEl = document.querySelector("#route-boat");
  const playBtn = document.querySelector("#route-play-btn");
  if (!nodes.length || !cardEl || !dateEl || !placeEl || !descEl) {
    return { setBoatProgress() {} };
  }

  let currentStop = "wuxi";
  let userPickedStop = false;
  let boatRatio = 0;
  let tourTimer = 0;
  let tourPlaying = false;
  const totalLen =
    routePath && typeof routePath.getTotalLength === "function" ? routePath.getTotalLength() : 0;

  function placeBoatAtRatio(ratio) {
    if (!boatEl || !routePath || totalLen <= 0) return;
    const clamped = Math.max(0, Math.min(1, ratio));
    boatRatio = clamped;
    const pt = routePath.getPointAtLength(clamped * totalLen);
    boatEl.style.opacity = "1";
    boatEl.setAttribute("transform", `translate(${pt.x.toFixed(1)},${pt.y.toFixed(1)})`);
  }

  function glideBoatTo(targetRatio) {
    if (!window.gsap || totalLen <= 0) {
      placeBoatAtRatio(targetRatio);
      return;
    }
    const obj = { t: boatRatio };
    window.gsap.to(obj, {
      t: targetRatio,
      duration: 0.72,
      ease: "power2.inOut",
      onUpdate() {
        placeBoatAtRatio(obj.t);
      },
    });
  }

  function stopTour() {
    tourPlaying = false;
    window.clearTimeout(tourTimer);
    if (playBtn) {
      playBtn.classList.remove("is-playing");
      playBtn.setAttribute("aria-pressed", "false");
      playBtn.textContent = "▶ 重走西迁路";
    }
  }

  function selectStop(key, fromTour = false) {
    const info = MIGRATION_STOPS[key];
    if (!info) return;
    userPickedStop = true;
    if (!fromTour) stopTour();
    soundApi.playSeal();
    passportApi.collect("migration");

    const targetNode = nodes.find((n) => n.dataset.stop === key);
    if (targetNode && boatEl) {
      const prog = Number(targetNode.dataset.progress);
      if (prog >= 0 && totalLen > 0) {
        if (fromTour) glideBoatTo(prog);
        else placeBoatAtRatio(prog);
      } else {
        boatEl.style.opacity = "0.55";
        boatEl.setAttribute("transform", "translate(360,112)");
      }
    }

    if (key === currentStop && !fromTour) return;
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

  if (playBtn) {
    playBtn.addEventListener("click", () => {
      if (tourPlaying) {
        stopTour();
        return;
      }
      tourPlaying = true;
      playBtn.classList.add("is-playing");
      playBtn.setAttribute("aria-pressed", "true");
      playBtn.textContent = "❚❚ 暂停行舟";

      // 保证路线完全显示以便演示
      if (routePath && totalLen > 0) {
        routePath.style.strokeDashoffset = "0";
      }

      let idx = 0;
      function nextStop() {
        if (!tourPlaying) return;
        selectStop(TOUR_ORDER[idx], true);
        idx += 1;
        if (idx < TOUR_ORDER.length) {
          tourTimer = window.setTimeout(nextStop, 1550);
        } else {
          tourTimer = window.setTimeout(stopTour, 1200);
        }
      }
      nextStop();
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

  return {
    setBoatProgress(progress) {
      if (!userPickedStop && !tourPlaying) placeBoatAtRatio(progress);
    },
  };
}

// ============================================================================
// 五、第十二章 XJTU 薪火传承切换模块（据西安交通大学官网 S16–S19）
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

function initXjtuTabs(soundApi) {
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
    soundApi.playSeal();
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
// 六、互动展厅：展卷问学（8 题纯前端史料问答）+ 我的第一等毛笔朱印书签卡
// ============================================================================

const QUIZ_ITEMS = [
  {
    q: "1907 年 9 月刚接任上海高等实业学堂监督，唐文治当月呈文推动的首项专业改革是什么？",
    options: [
      "将铁道班扩充为三年制铁路专科，建起学校第一个工程专科",
      "撤销全部工科课程，改办纯文史书院",
      "把校园整体迁往江苏无锡办学",
      "设立医学与农学两门专科",
    ],
    answer: 0,
    chapter: "ch3",
    chapterLabel: "第三章 · 弃官从教",
    note: "到任当月即扩设铁路专科，次年增设电机专科，1909 年续设航海专科，奠定近代工科根基（见 S1）。",
  },
  {
    q: "1910 年唐文治手订「勤、俭、敬、信」四字校训，后来演进为今日西安交通大学哪十六字校训？",
    options: [
      "自强不息、厚德载物、爱国奉献、追求真理",
      "精勤求学、敦笃励志、果毅力行、忠恕任事",
      "博学审问、慎思明辨、笃行致远、实事求是",
      "饮水思源、爱国荣校、崇实尚德、经世致用",
    ],
    answer: 1,
    chapter: "ch4",
    chapterLabel: "第四章 · 勤俭敬信",
    note: "四字校训于 1933 年演进为「精勤、敦笃、果毅、忠恕」，1937 年定型十六字，2005 年 4 月西安交大恢复启用（见 S17）。",
  },
  {
    q: "1916 年 12 月，即将出任北京大学校长的哪位教育家来交大演讲，提出「工业为最有价值的学问」？",
    options: ["严复", "蔡元培", "张伯苓", "梅贻琦"],
    answer: 1,
    chapter: "ch5",
    chapterLabel: "第五章 · 与蔡元培的三次交往",
    note: "蔡元培 1901 年曾任南洋公学特班总教习，1916 年 12 月 11 日来校演讲并高度评价路、电两科（见 S1、S5）。",
  },
  {
    q: "1918 年筹建老图书馆预算约八万元，交通部只拨三万余元，缺口主要是怎样补足的？",
    options: [
      "向外国银行抵押校舍借款",
      "削减教员半数薪水抵充工程款",
      "唐文治发《募捐启》带头捐一千元，向师生校友与社会募得五万余元",
      "搁置工程直至十年后才重新动工",
    ],
    answer: 2,
    chapter: "ch6",
    chapterLabel: "第六章 · 图书馆与铁路管理科",
    note: "唐文治借二十周年校庆发动募捐并首捐一千元，不到一年募得五万余元，新馆于 1919 年 10 月落成（见 S1）。",
  },
  {
    q: "1930 年交通大学第三十届毕业典礼上，唐文治认为欲成第一等学问、事业、人才，前提必先砥砺什么？",
    options: ["第一等体魄", "第一等品行", "第一等家世", "第一等功名"],
    answer: 1,
    chapter: "ch8",
    chapterLabel: "第八章 · 第一等品行",
    note: "「欲成第一等学问、事业、人才，必先砥砺第一等品行」，至今仍是西安交大文治书院的育人理念（见 S2、S7、S18）。",
  },
  {
    q: "1937 年抗战爆发后，年逾古稀且双目失明的唐文治如何保全无锡国专的办学弦歌？",
    options: [
      "就地停办学校，待战后重新招生",
      "租三条木船率师生携书箱内迁，辗转湘乡铜钿湾与桂林穿山复课",
      "将学校并入上海租界教会大学",
      "只在无锡城内改为函授通信授课",
    ],
    answer: 1,
    chapter: "ch9",
    chapterLabel: "第九章 · 率校西迁",
    note: "1937 年 11 月 4 日三舟离锡，经镇江、汉口、长沙抵湘乡复课，次年迁桂林穿山并增设国防地理与抗战史料课（见 S11）。",
  },
  {
    q: "上海孤岛时期，日伪逼迫唐文治出任伪交大董事长并签字，他的态度是？",
    options: [
      "暂且挂名签字以换取校舍经费",
      "婉辞赴任但接受敌伪资助维持国专",
      "断然拒签「行年七八十，此字可以不签矣」，改以私塾名义办学、不拿敌伪一分钱",
      "赴海外避居直至抗战结束",
    ],
    answer: 2,
    chapter: "ch10",
    chapterLabel: "第十章 · 沪校与气节",
    note: "1939 年起他改称「国学专修馆」以私塾名义在沪复校，生活困窘仍坚守民族气节（见 S10、S11）。",
  },
  {
    q: "2007 年西安交通大学在兴庆校区西南角成立哪座本科书院，以老校长之名续写工文并重传统？",
    options: ["彭康书院", "文治书院", "南洋书院", "仲英书院"],
    answer: 1,
    chapter: "ch12",
    chapterLabel: "第十二章 · 渭水文治",
    note: "文治书院聚集机械、能动、人居、化工、材料、航天等工科学子 2600 余人，秉承「第一等品行」育人理念（见 S18）。",
  },
];

const CARD_QUOTES = [
  {
    lines: ["欲成第一等学问、", "事业、人才，", "必先砥砺第一等品行。"],
    cite: "1930 年交通大学毕业训词",
  },
  {
    lines: ["实心实力求实学，", "实心实力务实业。"],
    cite: "1909–1915 交通大学校歌",
  },
  {
    lines: ["人生唯有廉节重，", "世界须凭骨气撑。"],
    cite: "唐文治勉励学子联语",
  },
  {
    lines: ["参天之木，必有其根；", "怀山之水，必有其源。"],
    cite: "西安交通大学校史文脉",
  },
];

function initCardStudio(soundApi) {
  const canvas = document.querySelector("#seal-card-canvas");
  const preview = document.querySelector("#seal-card-preview");
  const sealBtns = Array.from(document.querySelectorAll("#card-seal-picker .mini-seal-btn"));
  const quoteBtns = Array.from(document.querySelectorAll("#card-quote-picker .quote-chip"));
  const noteInput = document.querySelector("#card-note-input");
  const downloadBtn = document.querySelector("#card-download-btn");
  if (!canvas || !preview) {
    return { setQuizBadge() {}, setPassportCount() {}, render() {} };
  }

  const state = {
    seal: "勤",
    quoteIdx: 0,
    note: "",
    quizBadge: "饮水思源 · 一等风骨",
    stampsCount: 0,
    stampsTotal: 6,
  };

  function render() {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const W = canvas.width;
    const H = canvas.height;
    const brush = '"Ma Shan Zheng", "Noto Serif SC", "Songti SC", serif';
    const display = '"LXGW WenKai", "Kaiti SC", "STKaiti", "Noto Serif SC", serif';
    const serif = '"Noto Serif SC", "Songti SC", "STSong", serif';
    const ui = '"PingFang SC", "Noto Sans SC", -apple-system, sans-serif';

    const allStamped = state.stampsCount >= state.stampsTotal;

    // 暖宣纸渐变底色
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, "#f7f3e8");
    grad.addColorStop(1, "#f1ecdf");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // 宣纸细帘纹
    ctx.strokeStyle = "rgba(20, 20, 19, 0.028)";
    ctx.lineWidth = 1;
    for (let y = 24; y < H; y += 22) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // 外双框（集齐六印点缀暗金红细框）
    ctx.strokeStyle = allStamped ? "rgba(176, 114, 42, 0.65)" : "rgba(20, 20, 19, 0.28)";
    ctx.lineWidth = 2;
    ctx.strokeRect(36, 36, W - 72, H - 72);
    ctx.strokeStyle = allStamped ? "rgba(201, 43, 47, 0.3)" : "rgba(20, 20, 19, 0.12)";
    ctx.lineWidth = 1;
    ctx.strokeRect(48, 48, W - 96, H - 96);

    // 顶部眉题
    ctx.fillStyle = "#5d5a53";
    ctx.font = `500 20px ${ui}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("唐 文 治 生 平 长 卷  ·  一 等 书 签", W / 2, 108);

    // 细红短线
    ctx.fillStyle = "#c92b2f";
    ctx.fillRect(W / 2 - 28, 138, 56, 2.5);

    // 中心毛笔朱砂方印
    const sealSize = 216;
    const sx = (W - sealSize) / 2;
    const sy = 190;
    ctx.fillStyle = "#c92b2f";
    ctx.fillRect(sx, sy, sealSize, sealSize);
    ctx.strokeStyle = "rgba(245, 244, 237, 0.48)";
    ctx.lineWidth = 2;
    ctx.strokeRect(sx + 10, sy + 10, sealSize - 20, sealSize - 20);

    ctx.fillStyle = "#f7f3e8";
    ctx.font = `400 146px ${brush}`;
    ctx.fillText(state.seal, W / 2, sy + sealSize / 2 + 6);

    // 集齐六印角标闲章
    if (allStamped) {
      ctx.strokeStyle = "#b0722a";
      ctx.lineWidth = 1.6;
      ctx.strokeRect(W - 146, 192, 68, 110);
      ctx.fillStyle = "#b0722a";
      ctx.font = `400 24px ${brush}`;
      ctx.fillText("茹", W - 112, 222);
      ctx.fillText("经", W - 112, 248);
      ctx.fillText("六", W - 112, 274);
      ctx.fillText("印", W - 112, 298);
    }

    // 印下副标
    ctx.fillStyle = "#5d5a53";
    ctx.font = `400 22px ${serif}`;
    ctx.fillText("唐文治先生寄语", W / 2, 462);

    // 选定寄语正文（霞鹜文楷）
    const qObj = CARD_QUOTES[state.quoteIdx] || CARD_QUOTES[0];
    ctx.fillStyle = "#141413";
    ctx.font = `400 40px ${display}`;
    const lineH = 62;
    const startY = 546 - ((qObj.lines.length - 2) * lineH) / 2;
    qObj.lines.forEach((line, i) => {
      ctx.fillText(line, W / 2, startY + i * lineH);
    });

    // 出处小注
    ctx.fillStyle = "#5d5a53";
    ctx.font = `400 20px ${ui}`;
    ctx.fillText(`· ${qObj.cite} ·`, W / 2, startY + qObj.lines.length * lineH + 22);

    // 自勉短句
    const customNote = state.note.trim() || "兴庆梧桐下，自勉日新";
    ctx.strokeStyle = "rgba(20, 20, 19, 0.14)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(116, 816);
    ctx.lineTo(W - 116, 816);
    ctx.stroke();

    ctx.fillStyle = "#363532";
    ctx.font = `400 26px ${serif}`;
    ctx.fillText(`「${customNote}」`, W / 2, 868);

    // 问学与集印徽记行
    const badgeLine = allStamped
      ? `${state.quizBadge} · 六印全收`
      : state.stampsCount > 0
        ? `${state.quizBadge} · 集印 ${state.stampsCount}/${state.stampsTotal}`
        : state.quizBadge;
    ctx.fillStyle = allStamped ? "#b0722a" : "#c92b2f";
    ctx.font = `500 20px ${ui}`;
    ctx.fillText(badgeLine, W / 2, 936);

    // 底部网址
    ctx.fillStyle = "#5d5a53";
    ctx.font = `400 18px ${ui}`;
    ctx.fillText("wenzhi.luvch1nabest.me", W / 2, 994);

    try {
      preview.src = canvas.toDataURL("image/png");
    } catch {
      // 忽略导出异常
    }
  }

  sealBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      state.seal = btn.dataset.seal || "勤";
      sealBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-checked", String(active));
      });
      soundApi.playSeal();
      render();
    });
  });

  quoteBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      state.quoteIdx = Number(btn.dataset.quote) || 0;
      quoteBtns.forEach((b) => b.classList.toggle("is-active", b === btn));
      soundApi.playSeal();
      render();
    });
  });

  if (noteInput) {
    noteInput.addEventListener("input", () => {
      state.note = noteInput.value;
      render();
    });
  }

  if (downloadBtn) {
    downloadBtn.addEventListener("click", () => {
      render();
      soundApi.playSeal();
      const a = document.createElement("a");
      a.download = `tang-wenzhi-${state.seal}.png`;
      a.href = canvas.toDataURL("image/png");
      a.click();
    });
  }

  render();
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(render);
  }

  return {
    render,
    setQuizBadge(text) {
      state.quizBadge = text;
      render();
    },
    setPassportCount(n, total) {
      state.stampsCount = n;
      state.stampsTotal = total;
      render();
    },
  };
}

function initQuiz(soundApi, cardApi, passportApi, drawerApi) {
  const stepEl = document.querySelector("#quiz-step");
  const scoreEl = document.querySelector("#quiz-score");
  const dotsEl = document.querySelector("#quiz-dots");
  const bodyEl = document.querySelector("#quiz-body");
  const qEl = document.querySelector("#quiz-question");
  const optsEl = document.querySelector("#quiz-options");
  const fbEl = document.querySelector("#quiz-feedback");
  const verdictEl = document.querySelector("#quiz-feedback-verdict");
  const noteEl = document.querySelector("#quiz-feedback-note");
  const reviewBtn = document.querySelector("#quiz-review-btn");
  const nextBtn = document.querySelector("#quiz-next-btn");
  const summaryEl = document.querySelector("#quiz-summary");
  const rankEl = document.querySelector("#quiz-rank");
  const summaryTextEl = document.querySelector("#quiz-summary-text");
  const restartBtn = document.querySelector("#quiz-restart-btn");
  if (!stepEl || !qEl || !optsEl || !dotsEl) return;

  const keys = ["A", "B", "C", "D"];
  let current = 0;
  let score = 0;
  const results = new Array(QUIZ_ITEMS.length).fill(null);

  function renderDots() {
    dotsEl.innerHTML = "";
    results.forEach((res, idx) => {
      const span = document.createElement("span");
      span.className = "quiz-dot";
      if (res === true) span.classList.add("is-right");
      else if (res === false) span.classList.add("is-wrong");
      else if (idx === current) span.classList.add("is-current");
      dotsEl.appendChild(span);
    });
  }

  function showQuestion(idx) {
    const item = QUIZ_ITEMS[idx];
    bodyEl.hidden = false;
    summaryEl.hidden = true;
    fbEl.hidden = true;

    stepEl.textContent = `${idx + 1} / ${QUIZ_ITEMS.length}`;
    scoreEl.textContent = `已答对 ${score} 题`;
    qEl.textContent = item.q;
    optsEl.innerHTML = "";

    item.options.forEach((optText, optIdx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "quiz-opt";
      btn.innerHTML = `<span class="quiz-opt-key">${keys[optIdx]}</span><span>${optText}</span>`;
      btn.addEventListener("click", () => handleAnswer(optIdx));
      optsEl.appendChild(btn);
    });

    renderDots();
  }

  function handleAnswer(choiceIdx) {
    if (results[current] !== null) return;
    const item = QUIZ_ITEMS[current];
    const ok = choiceIdx === item.answer;
    results[current] = ok;
    if (ok) score += 1;

    soundApi.playChime(ok);

    const optBtns = Array.from(optsEl.querySelectorAll(".quiz-opt"));
    optBtns.forEach((btn, idx) => {
      btn.disabled = true;
      if (idx === item.answer) btn.classList.add("is-correct");
      else if (idx === choiceIdx && !ok) btn.classList.add("is-wrong");
    });

    scoreEl.textContent = `已答对 ${score} 题`;
    verdictEl.textContent = ok ? "答对了 · 史实吻合" : `再对照史料看看（应选 ${keys[item.answer]}）`;
    verdictEl.className = `quiz-feedback-verdict ${ok ? "is-right" : "is-wrong"}`;
    noteEl.textContent = item.note;
    reviewBtn.textContent = `翻回${item.chapterLabel}核验 ↗`;
    reviewBtn.dataset.reviewTarget = item.chapter;
    nextBtn.textContent = current === QUIZ_ITEMS.length - 1 ? "查看问学结卷 →" : "下一题 →";
    fbEl.hidden = false;
    renderDots();
  }

  function showSummary() {
    bodyEl.hidden = true;
    summaryEl.hidden = false;
    passportApi.collect("quiz");
    const total = QUIZ_ITEMS.length;
    let rank = "思源问学者";
    let desc = `本轮答对 ${score} / ${total} 题。右侧书签已为你更新题记，也可以翻回长卷各章细读史料后再测一次。`;
    if (score === total) {
      rank = "茹经知音 · 一等通卷";
      desc = `全对 ${score} / ${total} 题。从太仓进士到交大十四年，再到无锡国专与兴庆文治，先生一生的脉络你已了然于胸。右侧书签已自动镌刻通关题记，欢迎保存留念。`;
    } else if (score >= 6) {
      rank = "尚实学人 · 勤笃兼修";
      desc = `答对 ${score} / ${total} 题，对唐文治校长的办学理念与交大文脉把握很扎实。右侧书签已同步更新，挑一方心仪印字保存带走吧。`;
    }
    rankEl.textContent = rank;
    summaryTextEl.textContent = desc;
    cardApi.setQuizBadge(`展卷问学 · ${score}/${total} ${rank.split(" · ")[0]}`);
  }

  reviewBtn.addEventListener("click", () => {
    const chId = reviewBtn.dataset.reviewTarget;
    if (chId) scrollToPanel(chId, drawerApi);
  });

  nextBtn.addEventListener("click", () => {
    if (current < QUIZ_ITEMS.length - 1) {
      current += 1;
      showQuestion(current);
    } else {
      showSummary();
    }
  });

  if (restartBtn) {
    restartBtn.addEventListener("click", () => {
      current = 0;
      score = 0;
      results.fill(null);
      cardApi.setQuizBadge("饮水思源 · 一等风骨");
      showQuestion(0);
    });
  }

  showQuestion(0);
}

// ============================================================================
// 七、目录抽屉与图录放大灯箱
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
// 八、阅读状态指示、精准年表标尺与平滑跳转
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

  const activeAct =
    panel && panel.dataset.theme && panel.dataset.theme !== "cover"
      ? panel.dataset.theme
      : "act1";
  actPillButtons.forEach((btn) => {
    const active = btn.dataset.actTheme === activeAct;
    btn.classList.toggle("is-active", active);
    if (active) {
      btn.setAttribute("aria-current", "true");
    } else {
      btn.removeAttribute("aria-current");
    }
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

function jumpToSource(srcId, drawerApi) {
  if (!srcId) return;
  const sourcesDisclosure = document.querySelector("#sources-disclosure");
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
}

function initStoryReader(drawerApi) {
  const dialog = document.querySelector("#story-reader");
  const kickerEl = document.querySelector("#story-reader-kicker");
  const yearEl = document.querySelector("#story-reader-year");
  const titleEl = document.querySelector("#story-reader-title-text");
  const bodyEl = document.querySelector("#story-reader-body");
  const closeBtn = document.querySelector("#story-reader-close");
  if (!dialog || !bodyEl || !closeBtn) return { close: () => {} };

  function closeReader() {
    if (dialog.open) dialog.close();
  }

  function openReader(disclosure) {
    const sourceBody = disclosure.querySelector(".story-body");
    if (!sourceBody) return;
    const panel = disclosure.closest(".panel");
    const chapterNo = panel ? panel.querySelector(".chapter-no")?.textContent?.trim() || "" : "";
    const year = panel ? panel.querySelector(".chapter-year")?.textContent?.trim() || "" : "";
    const yearSuffix = panel ? panel.querySelector(".chapter-year-suffix")?.textContent?.trim() || "" : "";
    const chapterTitle = panel ? panel.querySelector(".chapter-title")?.textContent?.trim() || "" : "";
    const summaryLabel = disclosure.querySelector("summary span")?.textContent?.trim() || "史料详述";

    if (kickerEl) kickerEl.textContent = chapterNo || "史料详述";
    if (yearEl) yearEl.textContent = year + yearSuffix;
    if (titleEl) titleEl.textContent = chapterTitle || summaryLabel;

    bodyEl.replaceChildren();
    sourceBody.childNodes.forEach((node) => bodyEl.appendChild(node.cloneNode(true)));
    bodyEl.scrollTop = 0;

    if (activeController && activeController.lenis) {
      activeController.lenis.stop();
    }
    dialog.showModal();
  }

  document.querySelectorAll(".story-disclosure summary").forEach((summary) => {
    summary.addEventListener("click", (event) => {
      // 桌面横向固定屏高下改用宣纸弹层阅读，避免史料被压进窄框
      if (!document.documentElement.classList.contains("has-horizontal")) return;
      const disclosure = summary.closest(".story-disclosure");
      if (!disclosure) return;
      event.preventDefault();
      openReader(disclosure);
    });
  });

  bodyEl.addEventListener("click", (event) => {
    const link = event.target.closest("a[data-source]");
    if (!link) return;
    event.preventDefault();
    const srcId = link.dataset.source;
    closeReader();
    jumpToSource(srcId, drawerApi);
  });

  closeBtn.addEventListener("click", closeReader);
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) closeReader();
  });
  dialog.addEventListener("close", () => {
    if (activeController && activeController.lenis) {
      activeController.lenis.start();
    }
  });

  return { close: closeReader };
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

  document.querySelectorAll("[data-source]").forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      jumpToSource(link.dataset.source, drawerApi);
    });
  });
}

// ============================================================================
// 九、横向长卷引擎（差异化章节动效 + 淡墨底景慢速视差）
// ============================================================================

function enableHorizontalEngine(migrationApi) {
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
      prevent: (node) =>
        Boolean(
          node.closest(".disclosure-body, .story-body, .toc-list, .passport-popover, dialog[open], input, textarea")
        ),
    });
    lenis.on("scroll", ScrollTrigger.update);
    tickHandler = (time) => lenis.raf(time * 1000);
    gsap.ticker.add(tickHandler);
    gsap.ticker.lagSmoothing(0);
  }

  const getDistance = () => Math.max(0, track.scrollWidth - stage.clientWidth);

  const ctx = gsap.context(() => {
    // 1. 卷首开卷仪式
    const coverTl = gsap.timeline({ defaults: { ease: "power3.out" } });
    coverTl
      .from(".cover-scroll-edge", { scaleY: 0, duration: 0.72, clearProps: "transform" }, 0)
      .from(".cover-seal", { scale: 1.28, opacity: 0, duration: 0.45, clearProps: "opacity,transform" }, 0.06)
      .from(".cover-char", { opacity: 0, y: -14, duration: 0.48, stagger: 0.11, clearProps: "opacity,transform" }, 0.14)
      .from(".cover-meta, .cover-acts, .cover-cue", { opacity: 0, y: 14, duration: 0.56, stagger: 0.08, clearProps: "opacity,transform" }, 0.22)
      .fromTo(
        ".cover-art .art-frame",
        { clipPath: "inset(0 0 0 18%)", opacity: 0.35 },
        { clipPath: "inset(0 0 0 0%)", opacity: 1, duration: 0.85, clearProps: "clipPath,opacity" },
        0.18
      )
      .from(".scroll-guide", { opacity: 0, y: 8, duration: 0.6, clearProps: "opacity,y" }, 0.78);

    const scrollGuide = document.querySelector("#scroll-guide");
    if (scrollGuide) scrollGuide.classList.toggle("is-hidden", window.scrollY > 28);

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
          if (scrollGuide) scrollGuide.classList.toggle("is-hidden", scrollX > 28);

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

    // 卷首离开视差
    const coverPanel = document.querySelector("#cover");
    if (coverPanel) {
      const coverArtImg = coverPanel.querySelector(".cover-art img");
      const coverVertical = coverPanel.querySelector(".cover-vertical-col");
      if (coverArtImg) {
        gsap.fromTo(
          coverArtImg,
          { xPercent: 0, scale: 1 },
          {
            xPercent: 5,
            scale: 1.04,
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

    // 2. 幕间题记：背景淡墨底纹慢速漂移 + 水印逆向漂移 + 朱砂竖线实时拉伸 + 幕名掠入
    document.querySelectorAll(".panel-act").forEach((actPanel) => {
      const motif = actPanel.querySelector(".panel-motif");
      const watermark = actPanel.querySelector(".act-watermark");
      const rule = actPanel.querySelector(".act-rule");
      const titleEls = actPanel.querySelectorAll(".act-kicker, .act-title, .act-years, .act-note");

      if (motif) {
        gsap.fromTo(
          motif,
          { x: -24 },
          {
            x: 24,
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

      if (watermark) {
        gsap.fromTo(
          watermark,
          { x: 52, opacity: 0.35 },
          {
            x: -52,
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
              end: "left 38%",
              scrub: 0.35,
            },
          }
        );
      }

      if (titleEls.length) {
        gsap.fromTo(
          titleEls,
          { opacity: 0.42, x: 24 },
          {
            opacity: 1,
            x: 0,
            duration: 0.5,
            stagger: 0.06,
            ease: "power2.out",
            overwrite: "auto",
            scrollTrigger: {
              trigger: actPanel,
              containerAnimation: horizontalTween,
              start: "left 94%",
              end: "right 4%",
              toggleActions: "play reverse play reverse",
              fastScrollEnd: true,
            },
          }
        );
      }
    });

    // 3. 章节文字与互动机关温和可读入场
    panels.slice(1).forEach((panel) => {
      if (panel.classList.contains("panel-act")) return;
      const targets = panel.querySelectorAll(
        ".chapter-head, .chapter-lead, .memorial-widget, .voyage-stamps, .letter-widget, .fund-widget, .plaque-callout, .dilemma-card, .pull-quote, .story-disclosure, .motto-widget, .route-widget, .quiz-column, .card-studio, .doc-column, .colophon-inner"
      );
      if (!targets.length) return;

      gsap.fromTo(
        targets,
        { opacity: 0.48, y: 11 },
        {
          opacity: 1,
          y: 0,
          duration: 0.46,
          stagger: 0.05,
          ease: "power2.out",
          overwrite: "auto",
          scrollTrigger: {
            trigger: panel,
            containerAnimation: horizontalTween,
            start: "left 95%",
            end: "right 3%",
            toggleActions: "play reverse play reverse",
            fastScrollEnd: true,
            toggleClass: "is-in-view",
          },
        }
      );
    });

    // 4. 木刻版画横向画卷揭幕 + 景深视差
    document.querySelectorAll(".spread-figure.art-woodblock").forEach((fig) => {
      const panel = fig.closest(".panel");
      const frame = fig.querySelector(".art-frame");
      const img = fig.querySelector("img");
      if (!panel) return;
      if (frame) {
        gsap.fromTo(
          frame,
          { clipPath: "inset(0 28% 0 0)" },
          {
            clipPath: "inset(0 0% 0 0)",
            ease: "none",
            scrollTrigger: {
              trigger: panel,
              containerAnimation: horizontalTween,
              start: "left 94%",
              end: "left 44%",
              scrub: 0.35,
            },
          }
        );
      }
      if (img) {
        gsap.fromTo(
          img,
          { xPercent: -4, scale: 1.05 },
          {
            xPercent: 4,
            scale: 1.01,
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
      }
    });

    // 5. 历史档案照微倾落台
    document.querySelectorAll(".archival-mount").forEach((mount) => {
      const panel = mount.closest(".panel");
      if (!panel) return;
      gsap.fromTo(
        mount,
        { y: 16, rotate: -1.6 },
        {
          y: -10,
          rotate: 0.4,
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

    // 6. 第八章碑帖四句依次落墨
    const monumentLines = document.querySelectorAll("#ch8 .monument-line, #ch8 .monument-turn");
    const ch8 = document.querySelector("#ch8");
    if (monumentLines.length && ch8) {
      gsap.fromTo(
        monumentLines,
        { opacity: 0.2, x: 18 },
        {
          opacity: 1,
          x: 0,
          stagger: 0.22,
          ease: "none",
          scrollTrigger: {
            trigger: ch8,
            containerAnimation: horizontalTween,
            start: "left 90%",
            end: "left 26%",
            scrub: 0.4,
          },
        }
      );
    }

    // 7. 第九章西迁江河路线 + 木刻小舟沿江航行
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
          end: "left 22%",
          scrub: 0.45,
          onUpdate: (self) => {
            if (migrationApi) migrationApi.setBoatProgress(self.progress);
          },
        },
      });
    }
    if (routeNodes.length && ch9) {
      gsap.fromTo(
        routeNodes,
        { opacity: 0.28, scale: 0.78, transformOrigin: "center center" },
        {
          opacity: 1,
          scale: 1,
          duration: 0.4,
          stagger: 0.065,
          ease: "back.out(1.6)",
          overwrite: "auto",
          scrollTrigger: {
            trigger: ch9,
            containerAnimation: horizontalTween,
            start: "left 84%",
            end: "right 8%",
            toggleActions: "play reverse play reverse",
            fastScrollEnd: true,
          },
        }
      );
    }

    // 8. 卷尾纪录片卡片错峰浮现
    const docItems = document.querySelectorAll("#sources .doc-list li");
    const sourcesPanel = document.querySelector("#sources");
    if (docItems.length && sourcesPanel) {
      gsap.fromTo(
        docItems,
        { opacity: 0.35, x: 16 },
        {
          opacity: 1,
          x: 0,
          duration: 0.44,
          stagger: 0.07,
          ease: "power2.out",
          overwrite: "auto",
          scrollTrigger: {
            trigger: sourcesPanel,
            containerAnimation: horizontalTween,
            start: "left 88%",
            end: "right 6%",
            toggleActions: "play reverse play reverse",
            fastScrollEnd: true,
          },
        }
      );
    }

    // 9. 第三章、第六章史料数字计数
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
    "quiz",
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
// 十、移动端 / 窄屏纵向引擎
// ============================================================================

function enableVerticalEngine(allowMotion, migrationApi) {
  let ctx = null;

  if (allowMotion && window.gsap && window.ScrollTrigger) {
    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;
    gsap.registerPlugin(ScrollTrigger);

    ctx = gsap.context(() => {
      document.querySelectorAll(".spread-figure.art-woodblock .art-frame").forEach((frame) => {
        gsap.fromTo(
          frame,
          { clipPath: "inset(0 20% 0 0)" },
          {
            clipPath: "inset(0 0% 0 0)",
            ease: "none",
            scrollTrigger: {
              trigger: frame,
              start: "top 86%",
              end: "top 46%",
              scrub: 0.35,
            },
          }
        );
      });

      const monumentLines = document.querySelectorAll("#ch8 .monument-line, #ch8 .monument-turn");
      const ch8 = document.querySelector("#ch8");
      if (monumentLines.length && ch8) {
        gsap.fromTo(
          monumentLines,
          { opacity: 0.25, x: 12 },
          {
            opacity: 1,
            x: 0,
            stagger: 0.18,
            ease: "none",
            scrollTrigger: {
              trigger: ch8,
              start: "top 76%",
              end: "center 42%",
              scrub: 0.35,
            },
          }
        );
      }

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
            start: "top 72%",
            end: "bottom 56%",
            scrub: 0.4,
            onUpdate: (self) => {
              if (migrationApi) migrationApi.setBoatProgress(self.progress);
            },
          },
        });
      }

      panels.slice(1).forEach((panel) => {
        const targets = panel.querySelectorAll(
          ".act-inner, .chapter-head, .chapter-lead, .memorial-widget, .voyage-stamps, .letter-widget, .fund-widget, .plaque-callout, .dilemma-card, .pull-quote, .story-disclosure, .motto-widget, .route-widget, .quiz-column, .card-studio, .doc-column, .colophon-inner"
        );
        if (!targets.length) return;
        gsap.fromTo(
          targets,
          { opacity: 0.48, y: 11 },
          {
            opacity: 1,
            y: 0,
            duration: 0.44,
            stagger: 0.045,
            ease: "power2.out",
            overwrite: "auto",
            scrollTrigger: {
              trigger: panel,
              start: "top 88%",
              end: "bottom 10%",
              toggleActions: "play reverse play reverse",
              fastScrollEnd: true,
              toggleClass: "is-in-view",
            },
          }
        );
      });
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
// 十一、初始化入口与响应式切换
// ============================================================================

if (stage && track) {
  const soundApi = initSoundSystem();
  const cardApi = initCardStudio(soundApi);
  const passportApi = initStampPassport(soundApi, cardApi);
  initMemorialWidget(soundApi, passportApi);
  initVoyageWidget(soundApi);
  initMottoWidget(soundApi, passportApi);
  initLettersAndFundWidgets(soundApi, passportApi);
  const migrationApi = initMigrationMap(soundApi, passportApi);
  initDilemmaWidget(soundApi, passportApi);
  initXjtuTabs(soundApi);
  const drawerApi = initTocDrawer();
  initLightbox();
  const storyReaderApi = initStoryReader(drawerApi);
  initQuiz(soundApi, cardApi, passportApi, drawerApi);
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
      storyReaderApi.close();
      activeController.destroy();
      activeController = null;
    }

    mode = targetMode;
    activeController = wantHorizontal
      ? enableHorizontalEngine(migrationApi)
      : enableVerticalEngine(allowMotion, migrationApi);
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
