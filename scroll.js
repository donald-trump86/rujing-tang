// 长卷交互：桌面端纵向滚动时画心固定、画面横向平移；
// 移动端或系统开启「减少动态效果」时保持普通纵向排版。

const stage = document.querySelector("#scroll-stage");
const track = document.querySelector("#scroll-track");
const progress = document.querySelector("#scroll-progress");

// 页面没有长卷结构时直接退出。
if (stage && track && progress) {
  const desktopQuery = window.matchMedia("(min-width: 900px)");
  const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

  let horizontal = null;

  // GSAP 与 ScrollTrigger 以 defer 脚本加载，模块执行时二者已就绪。
  function enableHorizontal() {
    const gsap = window.gsap;
    gsap.registerPlugin(window.ScrollTrigger);

    const distance = () => Math.max(0, track.scrollWidth - stage.clientWidth);

    const tween = gsap.to(track, {
      x: () => -distance(),
      ease: "none",
      scrollTrigger: {
        trigger: stage,
        start: "top top",
        pin: true,
        scrub: true,
        anticipatePin: 1,
        end: () => "+=" + distance(),
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          progress.style.transform = "scaleX(" + self.progress + ")";
        },
      },
    });

    return {
      destroy() {
        tween.scrollTrigger.kill();
        tween.kill();
        gsap.set(track, { clearProps: "transform" });
        progress.style.transform = "";
      },
    };
  }

  function setup() {
    const enabled =
      Boolean(window.gsap && window.ScrollTrigger) &&
      desktopQuery.matches &&
      !motionQuery.matches;

    if (enabled && !horizontal) {
      horizontal = enableHorizontal();
    } else if (!enabled && horizontal) {
      horizontal.destroy();
      horizontal = null;
    }
  }

  setup();

  desktopQuery.addEventListener("change", setup);
  motionQuery.addEventListener("change", setup);

  // 字体加载后面板宽度可能变化，重新计算滚动距离。
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      if (horizontal && window.ScrollTrigger) {
        window.ScrollTrigger.refresh();
      }
    });
  }
}
