gsap.registerPlugin(ScrollTrigger);
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
let lenis = null;
if (!reduce && window.Lenis) {
  lenis = new Lenis({ lerp: 0.085, smoothWheel: true });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}

/* ---------- coins: one persistent ring that orbits the whole page ---------- */
const P =
  "M149.236 318.497L149.236 93.0427H238.185C255.285 93.0427 269.853 96.3085 281.889 102.84C293.925 109.299 303.099 118.289 309.41 129.811C315.795 141.26 318.988 154.47 318.988 169.442C318.988 184.413 315.759 197.624 309.3 209.073C302.842 220.521 293.485 229.438 281.229 235.823C269.046 242.208 254.294 245.401 236.974 245.401H180.28L180.28 207.201H229.268C238.442 207.201 246.001 205.623 251.946 202.467C257.964 199.238 262.441 194.798 265.376 189.147C268.385 183.423 269.89 176.854 269.89 169.442C269.89 161.956 268.385 155.424 265.376 149.847C262.441 144.196 257.964 139.829 251.946 136.747C245.928 133.591 238.295 132.013 229.048 132.013H196.903L196.903 318.497H149.236Z";
const face = (c) =>
  `<div class="f ${c}" style="transform:translateZ(calc(var(--u)*${c == "pf" ? 3 : 4}))"><svg viewBox="0 0 460 460"><path transform="translate(-4 25)" d="${P}"/></svg></div>`;
/* hero positions measured from the design frame (% of 1920x1080): x, y, tiltX, spin */
const H = [
  [23.3, 38, 62, 38],
  [38.3, 14, 62, -72],
  [60, 14, 62, -100],
  [78.6, 31, 62, -35],
  [79, 72, 66, 0],
  [24, 78, 68, 185],
  [41, 95, 62, -70],
  [64, 93, 62, -40],
];
const gold = [0, 0, 1, 0, 0, 1, 0, 1]; /* which hero coins start gold */
const root = document.getElementById("coins");
const coins = H.map((h, i) => {
  const el = document.createElement("div");
  el.className = "coin";
  el.style.setProperty("--g", gold[i]);
  let s = "";
  for (let l = 12; l >= 1; l--)
    s += `<div class="d${l == 12 ? " e" : ""}" style="transform:translateZ(calc(var(--u)*${-l * 2}))"></div>`;
  el.innerHTML = `<div class="persp"><div class="tilt">${s}<div class="d"></div>${face("pf")}${face("gf")}</div></div>`;
  root.appendChild(el);
  const dx = (h[0] - 50) / 29,
    dy = (h[1] - 54) / 42;
  const c = {
    el,
    persp: el.firstChild,
    tilt: el.querySelector(".tilt"),
    th: Math.atan2(dy, dx),
    k: Math.hypot(dx, dy),
  };
  gsap.to(c.persp, {
    y: gsap.utils.random(-12, 12),
    duration: gsap.utils.random(2.6, 4.2),
    yoyo: true,
    repeat: -1,
    ease: "sine.inOut",
  });
  return c;
});
const probe = document.createElement("div");
probe.style.cssText = "position:fixed;left:0;top:0;width:1px;height:100svh;visibility:hidden;pointer-events:none";
document.body.appendChild(probe);
const W = () => innerWidth,
  V = () => probe.offsetHeight || innerHeight;
let pointerX = 0,
  pointerY = 0,
  targetPointerX = 0,
  targetPointerY = 0;
if (!reduce) {
  window.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse") return;
    targetPointerX = (event.clientX / W() - 0.5) * 2;
    targetPointerY = (event.clientY / V() - 0.5) * 2;
  });
  const resetPointer = () => {
    targetPointerX = 0;
    targetPointerY = 0;
  };
  window.addEventListener("pointerleave", resetPointer);
  window.addEventListener("blur", resetPointer);
}
const sm = (x) => (x = Math.min(1, Math.max(0, x))) * x * (3 - 2 * x),
  L = (a, b, p) => a + (b - a) * p;
/* ring: t, radiusX%, radiusY%, centreX%, centreY%, scale  (t = scroll in viewport heights) */
const KF = [
  [0, 29, 42, 50, 54, 1],
  [1.1, 50, 52, 50, 50, 0.9],
  [3, 50, 52, 50, 50, 0.9],
  [4, 56, 58, 50, 50, 0.55],
  [5.4, 54, 56, 50, 50, 0.8],
  [9, 54, 56, 50, 50, 0.8],
];
const AK = [
  [0, 0],
  [0.15, 0],
  [1.1, 75],
  [2.9, 100],
  [4, 190],
  [5.2, 215],
  [6.5, 270],
  [9, 270],
]; /* ring angle: turns only between stops */
const seg = (K, t, fn) => {
  let i = 0;
  while (i < K.length - 2 && t > K[i + 1][0]) i++;
  const a = K[i],
    b = K[i + 1];
  return fn(a, b, sm((t - a[0]) / (b[0] - a[0])));
};
const ring = (t) => seg(KF, t, (a, b, p) => a.map((v, j) => L(v, b[j], p)));
const spin = (t) => seg(AK, t, (a, b, p) => L(a[1], b[1], p));
const mob = () => innerWidth <= 1100;
/* the one coin we lock onto: t, x%, y%, tiltX, spin, scale */
const SK = [
    [1.1, 56.5, 32, 64, 8, 1.33],
    [1.8, 57.5, 63, 64, -72, 1.25],
    [2.5, 43.5, 47, 62, 35, 1.2],
  ],
  SM = [
    [1.1, 56, 30, 64, 8, 1.1],
    [1.8, 60, 34, 64, -72, 1.05],
    [2.5, 44, 34, 62, 35, 1.05],
  ];
function tgt(t) {
  const K = mob() ? SM : SK;
  if (t >= 4.3)
    return mob() ? [0, 18, 14, 62, 20, 0.8] : [0, 24, 50, 62, 20, 1.3];
  if (t <= K[0][0]) return K[0];
  if (t >= K[2][0]) return K[2];
  const i = t < K[1][0] ? 0 : 1,
    a = K[i],
    b = K[i + 1],
    p = sm((t - a[0] - 0.15) / (b[0] - a[0] - 0.3));
  return a.map((v, j) => L(v, b[j], p));
}
const wf = (t) =>
  sm((t - 0.2) / 0.9) * (1 - sm((t - 2.9) / 1));
function frame(t) {
  if (t > 4.2) return; /* coins sit under the frame layer from here */
  const R = ring(t),
    A = spin(t),
    sp = (A * Math.PI) / 180,
    k0 = 1 - sm(t / 1.1);
  pointerX = L(pointerX, targetPointerX, 0.08);
  pointerY = L(pointerY, targetPointerY, 0.08);
  coins.forEach((c, i) => {
    c.el.style.display = mob() && [2, 4, 6].includes(i) ? "none" : ""; /* fewer coins on small screens */
    const kk = 1 + (c.k - 1) * k0,
      a = c.th + sp;
    let x = R[3] + R[1] * (mob() ? L(1.5, 1.1, sm(t / 1.1)) : 1) * kk * Math.cos(a),
      y = R[4] + R[2] * (mob() ? L(1.08, 1, sm(t / 1.1)) : 1) * kk * Math.sin(a),
      sc = R[5],
      rx = H[i][2],
      rz = H[i][3] + A * 0.6;
    if (i == 0) {
      const w = wf(t),
        T = tgt(t);
      x = L(x, T[1], w);
      y = L(y, T[2], w);
      rx = L(rx, T[3], w);
      rz = L(rz, T[4], w);
      sc = L(sc, T[5], w);
    }
    const pointerStrength = 0.65 + (i % 4) * 0.12;
    gsap.set(c.el, {
      x: ((x + pointerX * pointerStrength) * W()) / 100,
      y: ((y + pointerY * pointerStrength) * V()) / 100,
      scale: sc,
    });
    gsap.set(c.tilt, {
      rotationX: rx - pointerY * 7 * pointerStrength,
      rotation: rz + pointerX * 9 * pointerStrength,
    });
  });
}
gsap.ticker.add(() => frame(scrollY / V()));
frame(0);

/* ---------- page choreography (t = scroll / viewport height, 0 to 8) ---------- */
const tl = gsap.timeline({
  defaults: { ease: "power2.inOut" },
  scrollTrigger: {
    trigger: document.body,
    start: "top top",
    end: "bottom bottom",
    scrub: true,
    invalidateOnRefresh: true,
  },
});
tl.to(
  document.body,
  { backgroundColor: "#f6f6f1", duration: 1, ease: "none" },
  0,
);
tl.to(
  ".hero-in",
  {
    opacity: 0,
    y: -60,
    filter: "blur(16px)",
    duration: 0.6,
    ease: "none",
  },
  0.1,
);
const show = { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.35 },
  hide = { opacity: 0, y: -30, filter: "blur(18px)", duration: 0.3 };
gsap.set(".step", { opacity: 0, y: 40, filter: "blur(18px)" });
tl.to(".s1", show, 0.85)
  .to(".s1", hide, 1.5)
  .to(".s2", show, 1.55)
  .to(".s2", hide, 2.2)
  .to(".s3", show, 2.25)
  .to(".s3", hide, 3.1);
/* ---- frame layer: strips wipe up, questions blur in and slide off, FAQ, strips wipe away ---- */
const frameEl = document.getElementById("frame");
const strips = gsap.utils.toArray(".reveal-strip");
gsap.set(".pin", { opacity: 0, filter: "blur(22px)" });
tl.to("#coins", { opacity: 0, duration: 0.3, ease: "none" }, 3.9);
tl.fromTo(strips, { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.55, ease: "power2.inOut", stagger: 0.06 }, 3.05);
/* only the first tween on a property may render its start state at load, the rest wait their turn */
const slide = (i, t) => tl.fromTo("#track", { x: () => -innerWidth * (i - 1) }, { x: () => -innerWidth * i, duration: 0.7, ease: "power2.inOut", immediateRender: i === 1 }, t);
const blurIn = (el, t) => tl.to(el, { opacity: 1, filter: "blur(0px)", duration: 0.6, ease: "power2.out" }, t);
const blurOut = (el, t, d = 0.45) => tl.to(el, { opacity: 0, filter: "blur(20px)", duration: d, ease: "power2.in" }, t);
blurIn("#p1 .pin", 3.9); blurOut("#p1 .pin", 4.8); slide(1, 4.8);
blurIn("#p2 .pin", 5.2); blurOut("#p2 .pin", 6.0); slide(2, 6.0);
blurIn("#p3 .pin", 6.4); blurOut("#p3 .pin", 7.2); slide(3, 7.2);
blurIn("#p4 .pin", 7.7); blurOut("#p4 .pin", 9.0, 0.3);
tl.fromTo(strips, { clipPath: "inset(0% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 100% 0%)", duration: 0.55, ease: "power2.inOut", stagger: 0.06, immediateRender: false }, 9.2);
ScrollTrigger.create({ start: () => V() * 3.3, end: () => V() * 9.4, onToggle: (s) => { frameEl.style.pointerEvents = s.isActive ? "auto" : "none"; } });
tl.fromTo(
  ".big",
  { opacity: 0, y: 70, filter: "blur(30px)" },
  {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    duration: 0.8,
    ease: "power2.out",
  },
  9.35,
);
tl.fromTo(
  ".fl",
  { opacity: 0, filter: "blur(14px)" },
  { opacity: 1, filter: "blur(0px)", duration: 0.6, ease: "none" },
  9.6,
);
tl.to("#bg", { opacity: 1, duration: 1.1, ease: "none" }, 8.2);
tl.to(
  "#grid",
  { "--gl": "rgba(255,255,255,.16)", duration: 1.1, ease: "none" },
  8.2,
);
tl.to("nav", { backgroundColor: "#F1EBDC", color: "#111", duration: 0.6, ease: "none" }, 3.05);
tl.to(".join", { color: "#111", borderColor: "#111", duration: 0.6, ease: "none" }, 3.05);
tl.to("#clk", { color: "#F1EBDC", duration: 1.1, ease: "none" }, 8.2);
tl.to("#edge-blur", { opacity: 0, duration: 0.5, ease: "none" }, 9.5);
tl.to({}, { duration: 0.001 }, 10.199);

/* load-in: gaussian blur resolves */
const intro = gsap.timeline({
  defaults: { ease: "power3.out" },
  onComplete: () =>
    gsap.set(".persp,nav,.w,.hero-btns", { clearProps: "filter" }),
});
intro
  .from(
    ".persp",
    {
      opacity: 0,
      filter: "blur(36px)",
      duration: 1.9,
      stagger: { each: 0.12, from: "random" },
    },
    0,
  )
  .from("nav", { opacity: 0, filter: "blur(20px)", duration: 1.2 }, 0.1)
  .from(
    ".w",
    {
      opacity: 0,
      filter: "blur(24px)",
      y: 20,
      duration: 1.4,
      stagger: 0.12,
    },
    0.3,
  )
  .from(".hero-btns", { opacity: 0, filter: "blur(18px)", duration: 1.2 }, 0.9);
if (reduce) intro.progress(1);

const heroWord = document.getElementById("hero-word");
const heroHeading = heroWord.closest("h1");
const heroWords = ["Learn.", "Play.", "Create.", "Connect."];
let heroWordIndex = 0, swapping = false;
function swapWord() {
  if (swapping) return;
  swapping = true;
  heroWordIndex = (heroWordIndex + 1) % heroWords.length;
  const w0 = heroWord.offsetWidth;
  gsap.timeline({ onComplete: () => { swapping = false; } })
    .to(heroWord, { opacity: 0, filter: "blur(14px)", y: -10, duration: 0.45, ease: "power2.in" })
    .add(() => {
      heroWord.style.width = "auto";
      heroWord.textContent = heroWords[heroWordIndex];
      const w1 = heroWord.offsetWidth;
      heroWord.style.width = w0 + "px";
      heroHeading.setAttribute("aria-label", `Host a Quiz. Let Everyone ${heroWords[heroWordIndex]}`);
      gsap.to(heroWord, { width: w1, duration: 0.55, ease: "power2.inOut" });
    })
    .fromTo(heroWord, { opacity: 0, filter: "blur(14px)", y: 10 }, { opacity: 1, filter: "blur(0px)", y: 0, duration: 0.65, ease: "power2.out" }, ">");
}
if (!reduce) setTimeout(() => { swapWord(); setInterval(swapWord, 3200); }, 4200);

document.querySelectorAll(".opt").forEach((b) =>
  b.addEventListener("click", () => {
    b.parentNode
      .querySelectorAll(".opt")
      .forEach((o) => o.classList.remove("on"));
    b.classList.add("on");
  }),
);
document.querySelectorAll("[data-vh]").forEach((a) =>
  a.addEventListener("click", () => {
    const y = a.dataset.vh * V();
    lenis ? lenis.scrollTo(y, { duration: 2 }) : scrollTo({ top: y });
  }),
);
const fmt = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Kolkata",
  hour12: false,
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});
const tick = () => {
  document.getElementById("clk").textContent = fmt.format(new Date());
};
tick();
setInterval(tick, 1000);

document.querySelectorAll(".faq-item").forEach((it) => {
  const btn = it.querySelector("button");
  btn.addEventListener("click", () => {
    const wasOpen = it.classList.contains("open");
    document.querySelectorAll(".faq-item").forEach((x) => {
      x.classList.remove("open");
      x.querySelector("button").setAttribute("aria-expanded", "false");
    });
    if (!wasOpen) { it.classList.add("open"); btn.setAttribute("aria-expanded", "true"); }
  });
});
