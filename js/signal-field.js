/** Signal field: "Everything happens. Few things matter."
 * A cause-and-effect loop drawn on a canvas, about 11 seconds long:
 *   1. Everything happens: hundreds of points drift and flicker at random.
 *   2. Few things matter: most settle into a quiet dot grid; a few gather into one
 *      sage point, the brand's full stop.
 *   3. Effect: that point pulses, and each pulse sends a ripple through the grid.
 *   4. Release: the field scatters again and the loop restarts.
 * Runs only while visible, pauses with its own button, and draws one still frame
 * for visitors who prefer reduced motion. No dependencies, no network.
 */
const LOOP = 11;
const PULSES = [4.2, 5.25, 6.3];
const PAPER = [244, 245, 241];
const SAGE = [140, 150, 128];
const STILL_FRAME = 4.75;

const clamp = x => (x < 0 ? 0 : x > 1 ? 1 : x);
const easeInOut = x => { const t = clamp(x); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

export function initSignalField() {
  const host = document.querySelector('.signal-field');
  if (!host) return;
  const canvas = host.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const toggle = document.querySelector('.field-toggle');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  let width = 0, height = 0, dpr = 1, cx = 0, cy = 0, radius = 0;
  let dots = [];
  let time = 0, last = 0, frameId = 0, visible = false, paused = false;

  // Deterministic randomness so the composition is the same on every visit.
  let seed = 7;
  const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

  function build() {
    const box = host.getBoundingClientRect();
    width = box.width; height = box.height;
    if (!width || !height) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    seed = 7;
    const gap = width < 420 ? 15 : 19;
    const cols = Math.floor(width / gap), rows = Math.floor(height / gap);
    const ox = (width - (cols - 1) * gap) / 2, oy = (height - (rows - 1) * gap) / 2;
    cx = width / 2; cy = height / 2; radius = Math.min(width, height) * 0.075;
    dots = [];
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const hx = ox + i * gap, hy = oy + j * gap;
        dots.push({
          hx, hy, d: Math.hypot(hx - cx, hy - cy),
          sx: rand() * width, sy: rand() * height,
          phase: rand() * Math.PI * 2, speed: 0.3 + rand() * 0.7,
          alpha: 0.15 + rand() * 0.75, flicker: rand() * Math.PI * 2,
          lag: rand() * 0.35, pick: false, tx: 0, ty: 0,
        });
      }
    }
    // A few points matter. Shuffle, take a small share, and arrange them in a disc.
    const order = dots.map((_, k) => k);
    for (let k = order.length - 1; k > 0; k--) { const r = Math.floor(rand() * (k + 1)); [order[k], order[r]] = [order[r], order[k]]; }
    const count = Math.min(72, Math.max(36, Math.floor(dots.length * 0.07)));
    order.slice(0, count).forEach((k, m) => {
      const dot = dots[k];
      const angle = m * 2.39996; // golden angle: an even, organic fill
      const r = radius * Math.sqrt((m + 0.5) / count);
      dot.pick = true; dot.tx = Math.cos(angle) * r; dot.ty = Math.sin(angle) * r;
    });
  }

  function draw(total) {
    const t = total % LOOP;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const order = easeInOut((t - 2.2) / 1.8) * (1 - easeInOut((t - 9) / 2));

    const waves = PULSES.map(start => t - start).filter(age => age > 0 && age < 3.2);
    const reach = Math.max(width, height) * 0.42;
    // The disc swells briefly as each pulse leaves it: the cause before the effect.
    const kick = PULSES.reduce((sum, start) => { const age = t - start; return age > 0 ? sum + Math.exp(-age * 7) * 0.16 : sum; }, 0);

    if (order > 0.01) {
      const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius * 4.5);
      glow.addColorStop(0, `rgba(140,150,128,${0.24 * order})`);
      glow.addColorStop(1, 'rgba(140,150,128,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);
    }

    for (const dot of dots) {
      const driftX = Math.sin(total * 0.35 * dot.speed + dot.phase) * 22;
      const driftY = Math.cos(total * 0.3 * dot.speed + dot.phase * 1.3) * 22;
      const chaosX = dot.sx + driftX, chaosY = dot.sy + driftY;
      const flick = 0.5 + 0.5 * Math.sin(total * 1.7 * dot.speed + dot.flicker);

      if (dot.pick) {
        const s = easeInOut((t - 2.2 - dot.lag) / 1.8) * (1 - easeInOut((t - 9 - dot.lag * 0.5) / 2));
        const scale = 1 + kick;
        const x = chaosX + (cx + dot.tx * scale - chaosX) * s;
        const y = chaosY + (cy + dot.ty * scale - chaosY) * s;
        const c = mix(PAPER, SAGE, s);
        const a = dot.alpha * (0.35 + 0.65 * flick) * (1 - s) + s;
        ctx.fillStyle = `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${Math.min(1, a)})`;
        ctx.beginPath();
        ctx.arc(x, y, 1.3 + 1.5 * s, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }

      let x = chaosX + (dot.hx - chaosX) * order;
      let y = chaosY + (dot.hy - chaosY) * order;
      let a = dot.alpha * (0.35 + 0.65 * flick) * (1 - order) + 0.16 * order;
      if (order > 0.05 && waves.length) {
        let push = 0, lift = 0;
        for (const age of waves) {
          const front = age * reach;
          const k = Math.exp(-(((dot.d - front) / 26) ** 2));
          const fade = 1 - age / 3.2;
          push += k * 7 * fade; lift += k * 0.8 * fade;
        }
        if (push > 0.01) {
          const len = dot.d || 1;
          x += ((dot.hx - cx) / len) * push * order;
          y += ((dot.hy - cy) / len) * push * order;
          a += lift * order;
        }
      }
      ctx.fillStyle = `rgba(${PAPER[0]},${PAPER[1]},${PAPER[2]},${Math.min(1, a)})`;
      ctx.fillRect(x - 0.8, y - 0.8, 1.6, 1.6);
    }
  }

  const active = () => visible && !paused && !reduced.matches && !document.hidden;
  function tick(now) {
    frameId = 0;
    if (!active()) { last = 0; return; }
    time += last ? Math.min((now - last) / 1000, 0.05) : 0;
    last = now;
    draw(time);
    frameId = requestAnimationFrame(tick);
  }
  function sync() {
    if (active()) { if (!frameId) frameId = requestAnimationFrame(tick); }
    else { cancelAnimationFrame(frameId); frameId = 0; last = 0; }
  }
  function redraw() { build(); draw(reduced.matches ? STILL_FRAME : time); }

  function updateToggle() {
    if (!toggle) return;
    toggle.hidden = false;
    toggle.disabled = reduced.matches;
    toggle.setAttribute('aria-pressed', String(paused));
    toggle.setAttribute('aria-label', reduced.matches ? 'Reduced motion enabled' : paused ? 'Play animation' : 'Pause animation');
    toggle.querySelector('path').setAttribute('d', paused ? 'M3 2 L10 6 L3 10 Z' : 'M4 2 V10 M8 2 V10');
  }
  toggle?.addEventListener('click', () => { paused = !paused; updateToggle(); sync(); });

  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }, { threshold: 0.05 }).observe(host);
  if ('ResizeObserver' in window) new ResizeObserver(redraw).observe(host);
  else window.addEventListener('resize', redraw);
  reduced.addEventListener('change', () => { redraw(); updateToggle(); sync(); });
  document.addEventListener('visibilitychange', sync);

  // Start in the scattered state; reduced motion gets the settled, rippling frame.
  time = 0.6;
  redraw();
  updateToggle();
}
