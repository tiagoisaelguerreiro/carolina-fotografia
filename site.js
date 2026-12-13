const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const photos = [
  ['2026-11-25 at 03.02.10', 'os de sempre', 'Quatro amigos brindam no carro à luz do flash.'],
  ['2026-11-27 at 03.39.40', 'pela noite dentro', 'Três amigos conversam à mesa sob uma luz âmbar.'],
  ['2026-12-04 at 21.43.170', 'só mais uma', 'Três amigas de cachecol, uma delas de olhos fechados.', true],
  ['2026-12-04 at 21.43.17', 'foi ele!', 'Um rapaz aponta para a câmara enquanto o amigo se vira.'],
  ['2026-12-04 at 21.43.171', 'na cozinha', 'Amigos reunidos à volta de uma mesa na cozinha.'],
  ['2026-12-04 at 21.43.40', 'paz e amor', 'Um amigo sorri e faz o sinal da paz com as duas mãos.', true],
  ['2026-12-04 at 21.43.4100', 'um brinde a nós', 'Três amigos à mesa, um deles de copo erguido.'],
].map(([file, title, alt, vertical]) => ({
  src: 'fotos/WhatsApp Image ' + file + '.jpeg',
  title,
  alt,
  vertical,
}));

const wrap = (n) => (n + photos.length) % photos.length;
let paused = false;
const mobile = matchMedia('(max-width: 760px)');
const ease = 'cubic-bezier(.22,1,.36,1)';
function play(el, keys, duration, delay = 0, easing = ease) {
  if (paused) return;
  return el.animate(keys, { duration, delay, easing, fill: 'backwards' });
}
function picture(i) {
  const { src, alt, vertical } = photos[i];
  return `<span class="photo ${vertical ? 'vertical' : ''}"><img draggable="false" src="${src}" alt="${alt}"></span>`;
}
function print(i) {
  return `<button class="print" aria-label="Ampliar fotografia — ${photos[i].title}">${picture(i)}<span class="caption">${photos[i].title}</span></button>`;
}
const heart = '<svg class="ink heart" viewBox="0 0 90 80" aria-hidden="true"><use href="#heart"/></svg>';
const rays = '<svg class="ink rays" viewBox="0 0 64 58" aria-hidden="true"><use href="#rays"/></svg>';
const tape = '<span class="tape"></span>';
const table = $('.table');
const initial = [0, 2, 1, 6];
const places = initial.map((id, k) => {
  const el = document.createElement('div');
  el.className = 'place';
  el.innerHTML = print(id) + [tape + rays, heart, '', tape][k];
  $('.print-layer').append(el);
  return { el, id, button: $('.print', el), x: 0, y: 0 };
});
$('.stack').innerHTML =
  [1, 3]
    .map(
      (i) =>
        '<div class="extra print" aria-hidden="true">' +
        picture(i) +
        '<span class="caption">' +
        photos[i].title +
        '</span></div>',
    )
    .join('') +
  print(4) +
  tape +
  heart;
$('.stack button').onclick = (e) => openViewer(4, e.currentTarget);

// Drag using the untransformed table as the boundary, leaving the navigation clear.
function position(card, x, y) {
  const { el } = card;
  const bound = (v, min, max) => Math.max(min, Math.min(v, max));
  card.x = bound(x, -el.offsetLeft + 4, table.clientWidth - el.offsetLeft - el.offsetWidth - 4);
  card.y = bound(y, -el.offsetTop + 4, table.clientHeight - el.offsetTop - el.offsetHeight - 4);
  el.style.setProperty('--dx', card.x + 'px');
  el.style.setProperty('--dy', card.y + 'px');
}
function reset(card) {
  card.x = card.y = 0;
  card.el.style.removeProperty('--dx');
  card.el.style.removeProperty('--dy');
  card.el.style.removeProperty('z-index');
}
let dragging = false;
for (const card of places) {
  const { button, el } = card;
  let start, moved;
  button.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    start = { x: e.clientX, y: e.clientY, dx: card.x, dy: card.y };
    moved = false;
    button.setPointerCapture(e.pointerId);
  };
  button.onpointermove = (e) => {
    if (!start || !e.isPrimary) return;
    const dx = e.clientX - start.x,
      dy = e.clientY - start.y;
    if (!moved && Math.hypot(dx, dy) < 6) return;
    if (!moved) {
      dragging = moved = true;
      el.classList.add('grab');
      places.forEach((c) => {
        if (c.el.style.zIndex) c.el.style.zIndex = '3';
      });
      el.style.zIndex = '4';
      $('.drag-note').hidden = true;
    }
    position(card, start.dx + dx, start.dy + dy);
  };
  button.onlostpointercapture = () => {
    start = null;
    dragging = false;
    el.classList.remove('grab');
  };
  button.onclick = (e) => {
    if (!moved || e.detail === 0) openViewer(card.id, button);
  };
}
let lastWidth = innerWidth;
window.addEventListener('resize', () => {
  if (innerWidth !== lastWidth) places.forEach(reset);
  lastWidth = innerWidth;
});

let mix = 0;
$('.camera').onclick = () => {
  mix = wrap(mix + 1);
  play(
    $('.camera'),
    [
      { transform: 'rotate(-14deg) scale(.8)' },
      { transform: 'rotate(9deg) scale(1.54)' },
      { transform: 'none' },
    ],
    860,
  );
  play($('.exposure'), [{ opacity: 0.62 }, { opacity: 0 }], 480);
  places.forEach((card, k) => {
    const { el, button } = card;
    reset(card);
    card.id = wrap(initial[k] + mix);
    button.innerHTML = picture(card.id) + '<span class="caption">' + photos[card.id].title + '</span>';
    button.setAttribute('aria-label', 'Ampliar fotografia — ' + photos[card.id].title);
    launchPrint(el, k, true);
  });
};

// Both views share the same sequence and preserve the selected frame.
const archive = $('.archive'),
  film = $('.film'),
  grid = $('.grid'),
  dialog = $('dialog');
let selected = 0,
  viewing = 0,
  travel = 0;
function label(selector, i) {
  const legend = $('.legend', selector);
  legend.innerHTML = photos[i].title + '<small>0' + (i + 1) + ' &nbsp;/&nbsp; 0' + photos.length + '</small>';
  play(
    legend,
    [
      { opacity: 0.2, transform: 'translateY(6px)' },
      { opacity: 1, transform: 'none' },
    ],
    410,
  );
}
const frames = photos.map(({ title, vertical }, i) => {
  const btn = document.createElement('button');
  btn.innerHTML = picture(i);
  btn.setAttribute('aria-label', 'Ampliar fotografia — ' + title);
  btn.className = vertical ? 'portrait' : '';
  btn.onclick = () => openViewer(i, btn);
  grid.append(btn);
  const frame = btn.cloneNode(true);
  frame.className = 'frame';
  frame.onclick = () => (i === selected ? openViewer(i, frame) : advance(i - selected));
  $('.track').append(frame);
  return frame;
});
// A portrait occupies 9/16 of a landscape frame at the same height.
const widthOf = (i) => (photos[wrap(i)].vertical ? 9 / 16 : 1);
function distance(from, steps) {
  const dir = Math.sign(steps);
  let d = 0;
  for (let n = 0; n < Math.abs(steps); n++) {
    const at = from + n * dir;
    d += (dir * (widthOf(at) + widthOf(at + dir))) / 2;
  }
  return d;
}
function advance(delta) {
  if (Math.abs(delta) > 3) delta -= Math.sign(delta) * photos.length;
  travel -= distance(selected, delta) * $('.track').clientWidth + delta * innerWidth * 0.0125;
  selected = wrap(selected + delta);
  film.style.setProperty('--travel', travel + 'px');
  frames.forEach((frame, i) => {
    const slot = wrap(i - selected + 3) - 3;
    frame.style.setProperty('--slot', slot);
    frame.style.setProperty('--distance', distance(selected, slot));
    frame.style.visibility = Math.abs(slot) > 2 ? 'hidden' : '';
    frame.toggleAttribute('data-active', !slot);
    frame.tabIndex = slot ? -1 : 0;
    frame.setAttribute('aria-hidden', !!slot + '');
  });
  if (frames.includes(document.activeElement)) frames[selected].focus({ preventScroll: true });
  label(archive, selected);
}
advance(0);
$$('.switch button').forEach(
  (button) =>
    (button.onclick = () => {
      const isGrid = button.dataset.view === 'grid';
      $$('.switch button').forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
      $('.roll').hidden = isGrid;
      grid.hidden = !isGrid;
      (isGrid ? [...grid.children] : [film]).forEach((el, k) =>
        play(
          el,
          [
            { opacity: 0, translate: '0 25px' },
            { opacity: 1, translate: '0 0' },
          ],
          530,
          k * 50,
        ),
      );
    }),
);
const viewer = $('.viewer');
const autoplay = $('.autoplay');
let timer;
function scheduleSlide() {
  clearTimeout(timer);
  const duration = 5000;
  for (const node of [$('.progress'), $('.viewer .photo')]) node.getAnimations().forEach((a) => a.cancel());
  if (!dialog.classList.contains('playing')) return;
  play($('.progress'), [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], duration, 0, 'linear');
  play($('.viewer .photo'), [{ scale: 1 }, { scale: 1.055 }], duration, 0, 'linear');
  timer = setTimeout(() => show(1), duration);
}
function setPlayback(on) {
  dialog.classList.toggle('playing', on);
  autoplay.title = on ? 'Parar apresentação' : 'Iniciar apresentação';
  autoplay.setAttribute('aria-label', autoplay.title);
  scheduleSlide();
}
autoplay.onclick = () => setPlayback(!dialog.classList.contains('playing'));
dialog.onclose = () => setPlayback(false);
document.addEventListener('visibilitychange', () => {
  if (document.hidden && dialog.open) setPlayback(false);
});
function show(delta) {
  viewing = wrap(viewing + delta);
  viewer.innerHTML = picture(viewing);
  label(dialog, viewing);
  scheduleSlide();
  if (delta)
    play(
      viewer.firstChild,
      [
        { opacity: 0.15, transform: 'translateX(' + delta * 48 + 'px) scale(.97)' },
        { opacity: 1, transform: 'none' },
      ],
      460,
    );
}
function openViewer(i, source) {
  const from = $('.photo', source).getBoundingClientRect();
  const tilt = getComputedStyle(source).getPropertyValue('--angle') || '0deg';
  viewing = i;
  dialog.showModal();
  show(0);
  const to = viewer.getBoundingClientRect();
  const dx = from.x - to.x + (from.width - to.width) / 2;
  const dy = from.y - to.y + (from.height - to.height) / 2;
  const scale = Math.min(from.width / to.width, from.height / to.height);
  play(
    viewer,
    [{ transform: `translate(${dx}px,${dy}px) rotate(${tilt}) scale(${scale})` }, { transform: 'none' }],
    610,
  );
  play(dialog, [{ opacity: 0.12 }, { opacity: 1 }], 390);
  play($('.controls', dialog), rise, 470, 140);
}
$('.close').onclick = () => dialog.close();
dialog.onclick = (e) => {
  if (e.target === dialog) dialog.close();
};
for (const [root, zone, step] of [
  [archive, film, advance],
  [dialog, viewer, show],
]) {
  $('.next', root).onclick = () => step(1);
  $('.prev', root).onclick = () => step(-1);
  root.onkeydown = (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      step(e.key === 'ArrowRight' ? 1 : -1);
    }
  };
  let pointer,
    swiped = false;
  zone.onpointerdown = (e) => {
    if (e.isPrimary) {
      pointer = e;
      swiped = false;
    }
  };
  zone.onpointerup = (e) => {
    if (!pointer || pointer.pointerId !== e.pointerId) return;
    const dx = pointer.clientX - e.clientX,
      dy = pointer.clientY - e.clientY;
    pointer = null;
    if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      swiped = true;
      step(Math.sign(dx));
    }
  };
  zone.addEventListener(
    'click',
    (e) => {
      if (swiped && e.detail) e.stopPropagation();
    },
    true,
  );
}

const menu = $('.menu-button');
function toggleMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  $('header').classList.toggle('expanded', open);
}
menu.onclick = () => toggleMenu(menu.getAttribute('aria-expanded') === 'false');
document.addEventListener('click', (e) => {
  if (!menu.contains(e.target)) toggleMenu(false);
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') toggleMenu(false);
});
mobile.addEventListener('change', () => toggleMenu(false));
let feedback;
$('.copy').onclick = async () => {
  const email = $('.address a').textContent.trim();
  try {
    await navigator.clipboard.writeText(email);
    $('.status').textContent = 'E-mail copiado!';
  } catch {
    const range = document.createRange();
    range.selectNodeContents($('.address a'));
    getSelection().removeAllRanges();
    getSelection().addRange(range);
    $('.status').textContent = 'Seleciona e copia o endereço.';
  }
  clearTimeout(feedback);
  feedback = setTimeout(() => ($('.status').textContent = ''), 3000);
};

function draw(el, delay) {
  play(
    el,
    [
      { strokeDasharray: 1300, strokeDashoffset: 1300 },
      { strokeDasharray: 1300, strokeDashoffset: 0 },
    ],
    850,
    delay,
    'ease-in-out',
  );
}
const rise = [
  { opacity: 0, translate: '0 34px' },
  { opacity: 1, translate: '0 0' },
];

// The turntable consists of transparent Cycles renders, ordered by angle.
const cover = $('.cover'),
  intro = $('.intro'),
  camera = $('.camera'),
  canvas = $('.camera canvas');
const ctx = canvas.getContext('2d', { alpha: true });
const finder = $('.finder'),
  skip = $('.skip'),
  title = $('h1'),
  note = $('.drag-note'),
  cta = $('.primary'),
  flare = $('.flare');
const layers = [$('h1>span'), $('h1 em'), cta, note];
const reels = [];
const readFrame = (i) => 'assets/camera/' + String(i).padStart(2, '0') + '.webp';
let lastFrame = -1,
  raf,
  born,
  journey,
  headroom,
  centerY,
  centerSize,
  closeSize;
let px = 0,
  py = 0,
  mx = 0,
  my = 0,
  previous = -1,
  visible = true;
const clamp = (t) => Math.max(0, Math.min(1, t));
// Writing a style that has not changed still costs a style recalculation on every scroll frame.
const written = new WeakMap();
function put(el, prop, value) {
  let cache = written.get(el);
  if (!cache) written.set(el, (cache = {}));
  if (cache[prop] === value) return;
  cache[prop] = value;
  if (prop.startsWith('--')) el.style.setProperty(prop, value);
  else el.style[prop] = value;
}
function smooth(a, b, v) {
  const n = clamp((v - a) / (b - a));
  return n * n * (3 - 2 * n);
}
function displayFrame(id) {
  const target = Math.max(0, Math.min(72, Math.round(id)));
  let index = target;
  for (let d = 0; d < 73; d++) {
    if (reels[target - d]) {
      index = target - d;
      break;
    }
    if (reels[target + d]) {
      index = target + d;
      break;
    }
  }
  if (lastFrame === index || !reels[index]) return;
  const { source, x, y } = reels[index];
  ctx.clearRect(0, 0, 960, 800);
  ctx.drawImage(source, x, y);
  lastFrame = index;
}
function requestTick() {
  if (!raf) raf = requestAnimationFrame(animateCover);
}
function measure() {
  // The skirt is paper below the visible screen; the animation is laid out on the screen itself.
  const skirt = parseFloat(getComputedStyle(cover).getPropertyValue('--skirt')) || 0;
  const view = cover.offsetHeight - skirt;
  const h = parseFloat(getComputedStyle($('.sequence')).marginBottom) * -1 - skirt || innerHeight;
  headroom = Math.max(0, view - h);
  cover.style.setProperty('--overflow', headroom + 'px');
  journey = Math.max(1, archive.offsetTop - headroom);
  centerY =
    h / 2 +
    headroom -
    (table.offsetTop + intro.offsetTop - intro.offsetHeight / 2 + camera.offsetTop + camera.offsetHeight / 2);
  centerSize = Math.min(innerWidth * 0.88, h * 0.84) / camera.offsetWidth;
  closeSize = (Math.max(innerWidth, h) * 2.65) / camera.offsetWidth;
  previous = -1;
  requestTick();
}
function animateCover(now) {
  raf = 0;
  if (!born) born = now;
  const t = (now - born) / 1000;
  const p = paused ? 0 : clamp((scrollY - headroom) / journey);
  const opening = paused || scrollY > headroom + 4 ? 1 : smooth(0.35, 1.58, t);
  const focus = smooth(0.04, 0.44, p);
  const dive = smooth(0.59, 0.91, p);
  const reveal = smooth(0.8, 0.988, p);
  const flying = p > 0.12 && p < 0.94;
  const gone = p >= 0.988;
  if (previous !== p) {
    cover.classList.toggle('travelling', flying);
    cover.classList.toggle('past', gone);
    put(cover, 'opacity', 1 - reveal + '');
    const unfold = p > 0.6 && p < 1 ? 1 - smooth(0.79, 0.995, p) : 0;
    put(film, 'translate', unfold * 24 + 'vw 0');
    const blocked = p >= 0.94;
    if (cover.inert !== blocked) {
      cover.style.pointerEvents = blocked ? 'none' : '';
      cover.inert = blocked;
    }
    const spread = smooth(0.02, 0.36, p);
    put(finder, 'opacity', smooth(0.18, 0.37, p) * (1 - smooth(0.59, 0.73, p)) * 0.74 + '');
    put(finder, 'scale', 1.15 - 0.15 * focus + '');
    put(skip, 'opacity', smooth(0.17, 0.33, p) * (1 - smooth(0.56, 0.71, p)) + '');
    put(skip, 'visibility', p > 0.19 && p < 0.69 ? 'visible' : 'hidden');
    for (const [i, el] of layers.entries()) {
      put(el, 'opacity', 1 - smooth(0.01, 0.26, p) + '');
      put(el, 'transform', 'translateY(' + spread * (i === 0 ? 36 : 78) + 'px) scale(' + (1 - 0.16 * spread) + ')');
    }
    put(flare, 'opacity', 1 - smooth(0, 0.15, p) + '');
    places.forEach(({ el }, i) => {
      put(el, 'opacity', 1 - smooth(0.12, 0.37, p) + '');
      put(el, 'translate', (i % 2 ? 1 : -1) * spread * 37 + 'vw ' + (i < 2 ? -1 : 1) * spread * 29 + 'vh');
      put(el, 'rotate', (i % 2 ? 1 : -1) * spread * 35 + 'deg');
    });
    previous = p;
  }
  if (gone || !visible || document.hidden) return;
  mx += (px - mx) * 0.078;
  my += (py - my) * 0.078;
  const idle = paused ? 0 : Math.sin(t * 1.12);
  const idleAngle = paused ? 50 : 43 + idle * 10 + mx * 23;
  const angle = (1 - focus) * idleAngle + focus * (6 + 30 * smooth(0.42, 0.7, p));
  displayFrame((1 - opening) * (71 - 35 * smooth(0, 0.8, t)) + opening * angle);
  const move = 1 - opening + opening * focus;
  const scale = 1 + (centerSize - 1) * move + (closeSize - centerSize) * dive * dive;
  const tilt = (-8 + mx * 8 + idle * 2) * (1 - move) + (-13 + 13 * smooth(0.38, 0.69, p)) * focus;
  const cy = centerY * move + (1 - move) * (my * 12 + idle * 4);
  put(canvas, 'transform', 'translateY(' + cy + 'px) rotate(' + tilt + 'deg) scale(' + scale + ')');
  put(flare, 'visibility', opening < 0.94 ? 'hidden' : '');
  if (!dragging && p < 0.4) {
    places.forEach(({ el }, i) => {
      const depth = [29, 24, 21, 32][i];
      put(el, '--rx', (paused ? 0 : mx * depth) + 'px');
      put(el, '--ry', (paused ? 0 : my * depth) + 'px');
    });
  }
  if (!paused && p < 0.44) requestTick();
}
cover.addEventListener('pointermove', (e) => {
  if (paused || dragging || e.pointerType !== 'mouse') return;
  px = e.clientX / innerWidth - 0.5;
  py = e.clientY / innerHeight - 0.5;
});
cover.onpointerleave = () => {
  px = py = 0;
};
window.addEventListener('scroll', requestTick, { passive: true });
// Phone toolbars resize the viewport while scrolling; the cover is sized in lvh, so only width changes matter there.
const touch = matchMedia('(pointer: coarse)');
let measuredWidth = innerWidth;
window.addEventListener('resize', () => {
  if (touch.matches && innerWidth === measuredWidth) return;
  measuredWidth = innerWidth;
  measure();
});
document.fonts.ready.then(measure);
document.addEventListener('visibilitychange', requestTick);
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  requestTick();
}).observe(cover);
measure();
// Each angle is kept as a decoded bitmap cropped to the camera itself, so a new angle is a plain copy:
// nothing is decoded mid-scroll, and the transparent margins (about 40% of each frame) take no memory.
const probe = document.createElement('canvas');
probe.width = 240;
probe.height = 200;
const probeCtx = probe.getContext('2d', { willReadFrequently: true });
function bounds(image) {
  probeCtx.clearRect(0, 0, 240, 200);
  probeCtx.drawImage(image, 0, 0, 240, 200);
  const { data } = probeCtx.getImageData(0, 0, 240, 200);
  let x0 = 240,
    y0 = 200,
    x1 = -1,
    y1 = -1;
  for (let y = 0; y < 200; y++)
    for (let x = 0; x < 240; x++)
      if (data[(y * 240 + x) * 4 + 3]) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
  if (x1 < 0) return [0, 0, 960, 800];
  // A probe cell covers 4 canvas pixels; two cells of margin keep faint edge pixels.
  const left = Math.max(0, x0 - 2) * 4,
    top = Math.max(0, y0 - 2) * 4;
  return [left, top, Math.min(240, x1 + 3) * 4 - left, Math.min(200, y1 + 3) * 4 - top];
}
async function prepare(image, i) {
  try {
    await image.decode();
  } catch {
    if (!image.naturalWidth) return;
  }
  let frame = { source: image, x: 0, y: 0 };
  if (window.createImageBitmap)
    try {
      const [x, y, w, h] = bounds(image);
      frame = { source: await createImageBitmap(image, x, y, w, h), x, y };
    } catch {}
  reels[i] = frame;
  requestTick();
}
const priority = [71, 36, 49, 60, 54, 24, 12, 0];
for (const i of new Set([...priority, ...Array.from({ length: 73 }, (_, n) => 72 - n)])) {
  const image = new Image();
  image.src = readFrame(i);
  prepare(image, i);
}

// Optional local motion control, independent of OS-level preferences.
let scrolling;
function cancelTravel() {
  cancelAnimationFrame(scrolling);
  scrolling = 0;
}
for (const event of ['wheel', 'touchstart', 'keydown', 'pointerdown'])
  window.addEventListener(event, cancelTravel, { passive: true });
$('.motion').onclick = (e) => {
  paused = !paused;
  px = py = mx = my = 0;
  const control = e.currentTarget;
  control.title = paused ? 'Ativar animações' : 'Pausar animações';
  control.setAttribute('aria-label', control.title);
  if (paused) document.getAnimations().forEach((a) => a.cancel());
  document.documentElement.classList.toggle('still', paused);
  measure();
};
for (const link of $$('a[href="#portfolio"]')) {
  link.addEventListener('click', (e) => {
    if (paused || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    cancelTravel();
    const start = scrollY,
      end = archive.offsetTop;
    const duration = link === skip ? 580 : 1820;
    const begin = performance.now();
    function travel(time) {
      const fraction = clamp((time - begin) / duration);
      const n = (1 - Math.cos(fraction * Math.PI)) * 0.5;
      window.scrollTo({ top: start + (end - start) * n, behavior: 'instant' });
      if (fraction < 1) scrolling = requestAnimationFrame(travel);
      else {
        history.replaceState(null, '', '#portfolio');
        $('.switch button[aria-pressed=true]').focus({ preventScroll: true });
      }
    }
    scrolling = requestAnimationFrame(travel);
  });
}

// Photographs fly out from the camera, with different launch angles.
const entrance = [
  { opacity: 0, translate: '0 .46em', clipPath: 'inset(0 0 100% 0)', filter: 'blur(8px)' },
  { opacity: 1, translate: '0 0', clipPath: 'inset(-50% -20% -50% -20%)', filter: 'blur(0px)' },
];
play($('header'), [{ opacity: 0 }, { opacity: 1 }], 840, 160);
play(title.firstElementChild, entrance, 920, 990);
play($('h1 em'), entrance, 940, 1140);
draw($('.underline'), 1510);
play(cta, rise, 760, 1400);
play(note, rise, 790, 1800);
function launchPrint(el, i, repeat = false) {
  const side = i % 2 ? 1 : -1;
  const dx = innerWidth * 0.5 - el.offsetLeft - el.offsetWidth / 2;
  const dy = innerHeight * 0.47 - table.offsetTop - el.offsetTop - el.offsetHeight / 2;
  play(
    el,
    [
      { opacity: 0, translate: dx + 'px ' + dy + 'px', rotate: side * 45 + 'deg', scale: 0.12 },
      {
        opacity: 1,
        translate: dx * 0.72 + 'px ' + dy * 0.45 + 'px',
        rotate: side * -22 + 'deg',
        scale: 0.69,
        offset: 0.36,
      },
      {
        opacity: 1,
        translate: -dx * 0.054 + 'px ' + (-dy * 0.06 - 10) + 'px',
        rotate: side * 4 + 'deg',
        scale: 1.04,
        offset: 0.77,
      },
      { opacity: 1, translate: '0 0', rotate: '0deg', scale: 1 },
    ],
    repeat ? 830 : 1170,
    repeat ? i * 56 : 500 + i * 93,
    'cubic-bezier(.32,.08,.28,1)',
  );
  play(
    $('.photo', el),
    [{ filter: 'sepia(1) brightness(2)' }, { filter: 'none' }],
    1100,
    repeat ? 120 + i * 56 : 790 + i * 95,
  );
}
places.forEach(({ el }, i) => launchPrint(el, i));
const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach(({ target, isIntersecting }) => {
      if (!isIntersecting || paused) return;
      if (target.classList.contains('stack')) {
        $$('.extra', target).forEach((el, i) => {
          play(
            el,
            [
              { transform: 'rotate(0deg) translateY(36px)' },
              { transform: 'rotate(' + (i ? -9 : 16) + 'deg)' },
              { transform: getComputedStyle(el).transform },
            ],
            1380,
            170 + i * 80,
          );
        });
        play(target, rise, 830);
      } else if (target.classList.contains('bio')) {
        [...target.children].forEach((el, i) => play(el, rise, 810, i * 130));
      } else if (target.classList.contains('contact')) {
        play($('h2', target), entrance, 980, 110);
        draw($('.underline', target), 770);
        play($('.address', target), rise, 750, 450);
      } else if (target.classList.contains('roll')) {
        play(
          film,
          [
            { transform: 'perspective(1300px) rotateY(-9deg) translateX(14%)', opacity: 0.1 },
            { transform: 'none', opacity: 1 },
          ],
          1050,
        );
      } else play(target, rise, 800);
    });
  },
  { threshold: 0.13 },
);
$$('.reveal').forEach((el) => observer.observe(el));
