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
function nearestReady(id) {
  const target = Math.max(0, Math.min(72, id));
  for (let d = 0; d < 73; d++) {
    if (reels[target - d]) return target - d;
    if (reels[target + d]) return target + d;
  }
  return -1;
}
// 2D fallback: one exact render at a time, moved by a CSS transform.
function displayFrame(id) {
  const index = nearestReady(Math.round(id));
  if (lastFrame === index || index < 0) return;
  const { source, x, y } = reels[index];
  ctx.clearRect(0, 0, 960, 800);
  ctx.drawImage(source, x, y);
  lastFrame = index;
}

// WebGL draws the turntable on the GPU at the screen's own resolution: the camera is sharp at every
// size and scrolling never repaints it. Neighbouring renders are cross-faded, turning 73 steps of 1.5°
// into a continuous rotation, and the drop shadow CSS used to draw is blurred on the GPU the same way
// (0 6px 6px #33251333, in the camera's own coordinates). Without WebGL 2 the 2D canvas carries on.
function createRenderer() {
  if (!window.WebGL2RenderingContext || !window.createImageBitmap) return null;
  const el = document.createElement('canvas');
  const gl = el.getContext('webgl2', {
    premultipliedAlpha: true,
    antialias: false,
    depth: false,
    stencil: false,
  });
  if (!gl) return null;
  el.className = 'gl';
  el.setAttribute('aria-hidden', 'true');

  function program(vertex, fragment) {
    const prog = gl.createProgram();
    for (const [type, source] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ]) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, '#version 300 es\nprecision highp float;\n' + source);
      gl.compileShader(shader);
      gl.attachShader(prog, shader);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    const u = {};
    for (let i = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS); i--; ) {
      const { name } = gl.getActiveUniform(prog, i);
      u[name] = gl.getUniformLocation(prog, name);
    }
    return { prog, u };
  }
  const fill = 'layout(location = 0) in vec2 a;\nvoid main() { gl_Position = vec4(a * 2.0 - 1.0, 0.0, 1.0); }';
  // Copies an uploaded render into a mipmapped texture, premultiplying it when the upload was not.
  const prep = program(
    fill,
    `uniform sampler2D src;
    uniform bool straight;
    out vec4 o;
    void main() {
      vec4 c = texelFetch(src, ivec2(gl_FragCoord.xy), 0);
      o = straight ? vec4(c.rgb * c.a, c.a) : c;
    }`,
  );
  // One direction of a Gaussian blur of the alpha channel.
  const blur = program(
    fill,
    `uniform sampler2D src;
    uniform vec2 scale, offset, dir;
    uniform float sigma;
    uniform int radius;
    out vec4 o;
    void main() {
      vec2 uv = gl_FragCoord.xy * scale + offset;
      float sum = 0.0, total = 0.0;
      for (int i = -radius; i <= radius; i++) {
        float w = exp(-float(i * i) / (2.0 * sigma * sigma));
        vec2 q = uv + dir * float(i);
        vec2 k = step(vec2(0.0), q) * step(q, vec2(1.0));
        sum += texture(src, q).a * k.x * k.y * w;
        total += w;
      }
      o = vec4(0.0, 0.0, 0.0, sum / total);
    }`,
  );
  // Places frame-space (960 x 800) rectangles exactly where the CSS transform used to put the canvas.
  const paint = program(
    `layout(location = 0) in vec2 a;
    uniform vec4 quad;
    uniform vec2 shift, origin, view;
    uniform float unit;
    uniform mat2 m;
    out vec2 f;
    void main() {
      f = quad.xy + a * quad.zw;
      vec2 s = origin + m * ((f - vec2(480.0, 400.0)) * unit + shift);
      gl_Position = vec4(s.x / view.x * 2.0 - 1.0, 1.0 - s.y / view.y * 2.0, 0.0, 1.0);
    }`,
    `in vec2 f;
    uniform sampler2D a0, a1, flow;
    uniform vec4 r0, r1, tint;
    uniform vec2 tile;
    uniform float t, spread;
    uniform bool shadow, moving;
    out vec4 o;
    // Where each point of render i goes in render i+1 (the motion atlas: one 240 x 200 tile per pair of
    // neighbouring renders, half-pixel steps around 128).
    vec2 motion(vec2 p) {
      vec2 q = clamp(p * 0.25, vec2(0.5), vec2(239.5, 199.5));
      vec2 v = textureLod(flow, (tile + q) / vec2(1920.0, 1801.0), 0.0).rg;
      return (v * 255.0 - 128.0) * 0.5;
    }
    // Near full size and when enlarged, renders are resampled with a Catmull-Rom cubic (nine bilinear
    // taps), the sharp filter browsers use for scaled images. Shrunk further, each screen pixel averages
    // its whole footprint from a fine mip level: crisp, without the shimmer of plain sampling.
    vec4 cubic(sampler2D s, vec2 uv, vec2 size) {
      vec2 p = uv * size;
      vec2 c1 = floor(p - 0.5) + 0.5;
      vec2 f = p - c1;
      vec2 w0 = f * (-0.5 + f * (1.0 - 0.5 * f));
      vec2 w1 = 1.0 + f * f * (-2.5 + 1.5 * f);
      vec2 w2 = f * (0.5 + f * (2.0 - 1.5 * f));
      vec2 w3 = f * f * (-0.5 + 0.5 * f);
      vec2 w12 = w1 + w2;
      vec2 t0 = (c1 - 1.0) / size, t3 = (c1 + 2.0) / size, t12 = (c1 + w2 / w12) / size;
      vec4 r = (textureLod(s, vec2(t0.x, t0.y), 0.0) * w0.x + textureLod(s, vec2(t12.x, t0.y), 0.0) * w12.x
        + textureLod(s, vec2(t3.x, t0.y), 0.0) * w3.x) * w0.y
        + (textureLod(s, vec2(t0.x, t12.y), 0.0) * w0.x + textureLod(s, vec2(t12.x, t12.y), 0.0) * w12.x
        + textureLod(s, vec2(t3.x, t12.y), 0.0) * w3.x) * w12.y
        + (textureLod(s, vec2(t0.x, t3.y), 0.0) * w0.x + textureLod(s, vec2(t12.x, t3.y), 0.0) * w12.x
        + textureLod(s, vec2(t3.x, t3.y), 0.0) * w3.x) * w3.y;
      r = clamp(r, 0.0, 1.0);
      return vec4(min(r.rgb, vec3(r.a)), r.a);
    }
    vec4 average(sampler2D s, vec2 uv, vec2 dx, vec2 dy, float fw) {
      float span = spread * (fw - 1.0);
      float lod = max(0.0, log2(max(span, 1.0)) - 2.0);
      vec2 sx = dx * (span / fw), sy = dy * (span / fw);
      vec4 c = vec4(0.0);
      for (int i = 0; i < 4; i++)
        for (int j = 0; j < 4; j++)
          c += textureLod(s, uv + sx * ((float(i) + 0.5) / 4.0 - 0.5) + sy * ((float(j) + 0.5) / 4.0 - 0.5), lod);
      return c / 16.0;
    }
    vec4 take(sampler2D s, vec4 r, vec2 p) {
      vec2 uv = (p - r.xy) / r.zw;
      vec2 dx = dFdx(uv), dy = dFdy(uv);
      vec2 k = step(vec2(0.0), uv) * step(uv, vec2(1.0));
      vec4 c;
      if (shadow) c = texture(s, uv);
      else {
        float fw = max(length(dx * r.zw), length(dy * r.zw));
        if (fw <= 1.5) c = cubic(s, uv, r.zw);
        else if (fw >= 2.5) c = average(s, uv, dx, dy, fw);
        else c = mix(cubic(s, uv, r.zw), average(s, uv, dx, dy, fw), fw - 1.5);
      }
      return c * k.x * k.y;
    }
    void main() {
      // A camera at rest shows one exact render. In between, both neighbouring renders are moved part of
      // the way along the motion between them and then blended, so the camera turns instead of dissolving.
      vec4 c;
      if (t <= 0.0) c = take(a0, r0, f);
      else if (t >= 1.0) c = take(a1, r1, f);
      else {
        vec2 d = moving ? motion(f) : vec2(0.0);
        c = mix(take(a0, r0, f - t * d), take(a1, r1, f + (1.0 - t) * d), t);
      }
      o = shadow ? tint * c.a : c;
    }`,
  );

  // Reads back the motion atlas's last row, a known pattern, to check its bytes arrived untouched.
  const verify = program(
    fill,
    `uniform sampler2D src;
    out vec4 o;
    void main() { o = vec4(texelFetch(src, ivec2(int(gl_FragCoord.x), 1800), 0).rgb, 1.0); }`,
  );

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  const fbo = gl.createFramebuffer();
  const raw = gl.createTexture();
  function texture(w, h, levels = 1) {
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texStorage2D(gl.TEXTURE_2D, levels, gl.RGBA8, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, levels > 1 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return tex;
  }
  function target(tex, w, h) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.viewport(0, 0, w, h);
  }
  function rawUpload(source) {
    gl.bindTexture(gl.TEXTURE_2D, raw);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  }

  // Browsers differ on whether an uploaded ImageBitmap arrives premultiplied; ask once.
  let straight = null;
  const ready = createImageBitmap(new ImageData(new Uint8ClampedArray([255, 0, 0, 128]), 1, 1), {
    premultiplyAlpha: 'premultiply',
  }).then((probe) => {
    rawUpload(probe);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, raw, 0);
    const px = new Uint8Array(4);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    straight = px[0] > 192;
  });

  // The most recently used renders stay on the GPU; the rest wait as bitmaps.
  const cache = new Map();
  function entry(i) {
    let e = cache.get(i);
    if (e) {
      cache.delete(i);
      cache.set(i, e);
      return e;
    }
    const { source, x, y } = reels[i];
    const bitmap = !(source instanceof HTMLImageElement);
    const w = bitmap ? source.width : source.naturalWidth,
      h = bitmap ? source.height : source.naturalHeight;
    rawUpload(source);
    const tex = texture(w, h, Math.floor(Math.log2(Math.max(w, h))) + 1);
    target(tex, w, h);
    gl.disable(gl.BLEND);
    gl.useProgram(prep.prog);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, raw);
    gl.uniform1i(prep.u.src, 0);
    gl.uniform1i(prep.u.straight, bitmap && straight ? 1 : 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.generateMipmap(gl.TEXTURE_2D);
    e = { tex, rect: [x, y, w, h], shadow: null, sigma: 0 };
    cache.set(i, e);
    if (cache.size > 12) {
      const [oldest, old] = cache.entries().next().value;
      gl.deleteTexture(old.tex);
      if (old.shadow) gl.deleteTexture(old.shadow.tex);
      cache.delete(oldest);
    }
    return e;
  }
  // The shadow of one render: its alpha blurred at a quarter of the resolution, which a blur this
  // wide cannot tell apart from full resolution.
  function shadowOf(e, sigma) {
    if (e.shadow && e.sigma === sigma) return e.shadow;
    if (e.shadow) gl.deleteTexture(e.shadow.tex);
    const D = 4,
      margin = Math.ceil(3 * sigma) + D;
    const [x, y, w, h] = e.rect;
    const sw = Math.ceil((w + 2 * margin) / D),
      sh = Math.ceil((h + 2 * margin) / D);
    const s = sigma / D;
    const passes = [
      [texture(sw, sh), e.tex, [D / w, D / h], [-margin / w, -margin / h], [D / w, 0]],
      [texture(sw, sh), null, [1 / sw, 1 / sh], [0, 0], [0, 1 / sh]],
    ];
    passes[1][1] = passes[0][0];
    gl.disable(gl.BLEND);
    gl.useProgram(blur.prog);
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(blur.u.src, 0);
    gl.uniform1f(blur.u.sigma, s);
    gl.uniform1i(blur.u.radius, Math.min(96, Math.ceil(3 * s)));
    for (const [out, src, scale, offset, dir] of passes) {
      target(out, sw, sh);
      gl.bindTexture(gl.TEXTURE_2D, src);
      gl.uniform2fv(blur.u.scale, scale);
      gl.uniform2fv(blur.u.offset, offset);
      gl.uniform2fv(blur.u.dir, dir);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    gl.deleteTexture(passes[0][0]);
    e.shadow = { tex: passes[1][0], rect: [x - margin, y - margin, sw * D, sh * D] };
    e.sigma = sigma;
    return e.shadow;
  }
  const union = (a, b) => {
    const x = Math.min(a[0], b[0]),
      y = Math.min(a[1], b[1]);
    return [x, y, Math.max(a[0] + a[2], b[0] + b[2]) - x, Math.max(a[1] + a[3], b[1] + b[3]) - y];
  };

  // Until the motion atlas arrives (or if it cannot be trusted), neighbouring renders are cross-faded.
  let flowTex = null;
  const noFlow = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, noFlow);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([128, 128, 128]));

  let view = [1, 1],
    centre = [0, 0],
    unit = 1;
  const api = {
    el,
    ready,
    spread: 0.6,
    layout(left, top, width, height, cameraWidth, cameraHeight) {
      const place = () =>
        Object.assign(el.style, {
          left: -left + 'px',
          top: -top + 'px',
          width: width + 'px',
          height: height + 'px',
        });
      place();
      // Snap the canvas to whole device pixels: at a fractional position the browser would resample
      // all of it, softening the camera by up to half a pixel.
      const dpr = devicePixelRatio || 1,
        at = el.getBoundingClientRect();
      left += (at.left * dpr - Math.round(at.left * dpr)) / dpr;
      top += (at.top * dpr - Math.round(at.top * dpr)) / dpr;
      place();
      const max = gl.getParameter(gl.MAX_RENDERBUFFER_SIZE);
      const k = Math.min(devicePixelRatio || 1, 3, max / width, max / height);
      el.width = Math.round(width * k);
      el.height = Math.round(height * k);
      view = [width, height];
      centre = [left + cameraWidth / 2, top + cameraHeight / 2];
      unit = cameraWidth / 960;
    },
    motion(image) {
      if (gl.isContextLost() || image.naturalWidth !== 1920 || image.naturalHeight !== 1801) return;
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, image);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.BROWSER_DEFAULT_WEBGL);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const check = texture(256, 1);
      target(check, 256, 1);
      gl.disable(gl.BLEND);
      gl.useProgram(verify.prog);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.uniform1i(verify.u.src, 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      const px = new Uint8Array(256 * 4);
      gl.readPixels(0, 0, 256, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      gl.deleteTexture(check);
      let exact = true;
      for (let x = 0; x < 256; x++)
        if (px[x * 4] !== x || px[x * 4 + 1] !== 255 - x || px[x * 4 + 2] !== (x * 7) % 256) exact = false;
      if (exact) flowTex = tex;
      else gl.deleteTexture(tex);
      return exact;
    },
    // frame: fractional render index; the rest is the transform the canvas used to get from CSS.
    draw(frame, cy, tilt, scale, withShadow) {
      if (straight === null || gl.isContextLost()) return false;
      let i0 = Math.floor(frame),
        i1 = Math.min(72, i0 + 1),
        t = frame - i0;
      if (!reels[i0] || !reels[i1] || t < 0.002) {
        i0 = i1 = nearestReady(Math.round(frame));
        t = 0;
      }
      if (i0 < 0) return false;
      const e0 = entry(i0),
        e1 = i1 === i0 ? e0 : entry(i1);
      const sigma = 3 / unit;
      const s0 = withShadow && shadowOf(e0, sigma),
        s1 = withShadow && (e1 === e0 ? s0 : shadowOf(e1, sigma));

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      const { u } = paint;
      gl.useProgram(paint.prog);
      const r = (tilt * Math.PI) / 180,
        cos = Math.cos(r) * scale,
        sin = Math.sin(r) * scale;
      gl.uniformMatrix2fv(u.m, false, [cos, sin, -sin, cos]);
      gl.uniform2f(u.origin, centre[0], centre[1] + cy);
      gl.uniform2fv(u.view, view);
      gl.uniform1f(u.unit, unit);
      gl.uniform1f(u.t, t);
      gl.uniform1f(u.spread, api.spread);
      gl.uniform1i(u.a0, 0);
      gl.uniform1i(u.a1, 1);
      gl.uniform1i(u.flow, 2);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, flowTex || noFlow);
      gl.uniform2f(u.tile, (i0 % 8) * 240, Math.floor(i0 / 8) * 200);
      const moving = !!flowTex && i1 === i0 + 1 && t > 0;
      const layer = (a, b, shift, shadow) => {
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, a.tex);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, b.tex);
        gl.uniform4fv(u.r0, a.rect);
        gl.uniform4fv(u.r1, b.rect);
        gl.uniform4fv(u.quad, union(a.rect, b.rect));
        gl.uniform2fv(u.shift, shift);
        gl.uniform1i(u.shadow, shadow ? 1 : 0);
        // A blurred shadow cannot show a dissolve; only the camera itself follows the motion.
        gl.uniform1i(u.moving, moving && !shadow ? 1 : 0);
        gl.uniform4fv(u.tint, [0x33 / 1275, 0x25 / 1275, 0x13 / 1275, 0.2]);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      };
      if (withShadow) layer(s0, s1, [0, 6], true);
      layer(e0, e1, [0, 0], false);
      return true;
    },
  };
  return api;
}
let renderer = null;
try {
  renderer = createRenderer();
} catch (error) {
  console.warn('WebGL camera unavailable, using 2D canvas', error);
}
if (renderer) {
  camera.prepend(renderer.el);
  renderer.el.addEventListener('webglcontextlost', () => {
    renderer.el.remove();
    renderer = null;
    canvas.hidden = false;
    lastFrame = -1;
    previous = -1;
    requestTick();
  });
  renderer.ready.then(() => {
    if (!renderer) return;
    canvas.hidden = true;
    renderer.ready = null;
    previous = -1;
    requestTick();
  });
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
  if (renderer) {
    // The WebGL canvas covers the whole cover (2px spare on each side), positioned from the camera.
    const box = cover.getBoundingClientRect(),
      from = intro.getBoundingClientRect(),
      style = getComputedStyle(camera);
    const left = from.left - box.left + camera.offsetLeft + 2,
      top = from.top - box.top + camera.offsetTop + 2;
    renderer.layout(left, top, box.width + 4, cover.offsetHeight + 4, parseFloat(style.width), parseFloat(style.height));
  }
  previous = -1;
  requestTick();
}
let lastNow = 0,
  shownP = null,
  shownFrame = null,
  frameGoal = NaN,
  stillFor = 0,
  frameOffset = 0;
function animateCover(now) {
  raf = 0;
  if (!born) born = now;
  const t = (now - born) / 1000;
  // Seconds since the previous tick; after a pause the first tick counts as one frame.
  const dt = now - lastNow > 100 ? 1 / 60 : (now - lastNow) / 1000;
  lastNow = now;
  // The cover glides after the scroll position: a mouse wheel moves the page in notches and a finger
  // in uneven steps, but the animation itself moves continuously.
  const target = paused ? 0 : clamp((scrollY - headroom) / journey);
  shownP = shownP === null || paused ? target : shownP + (target - shownP) * (1 - Math.exp(-dt / 0.1));
  if (Math.abs(target - shownP) < 0.0003) shownP = target;
  const p = shownP;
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
  if (p !== target) requestTick();
  if (gone || !visible || document.hidden) return;
  // The same easing per second at any refresh rate (it was 0.078 per frame at 60 Hz).
  const follow = 1 - Math.pow(1 - 0.078, dt * 60);
  mx += (px - mx) * follow;
  my += (py - my) * follow;
  const idle = paused ? 0 : Math.sin(t * 1.12);
  const idleAngle = paused ? 50 : 43 + idle * 10 + mx * 23;
  const angle = (1 - focus) * idleAngle + focus * (6 + 30 * smooth(0.42, 0.7, p));
  const frame = Math.max(0, Math.min(72, (1 - opening) * (71 - 35 * smooth(0, 0.8, t)) + opening * angle));
  // While the angle moves, the camera turns through the motion between neighbouring renders. Once it
  // has been still for a moment it glides onto the nearest render, so a camera at rest is one exact
  // Cycles frame; the glide eases in and out, so turning points of the sway never twitch.
  stillFor = Math.abs(frame - frameGoal) < 1e-4 ? stillFor + dt : 0;
  frameGoal = frame;
  const resting = stillFor > 0.15;
  const aim = resting ? Math.round(frame) - frame : 0;
  frameOffset += (aim - frameOffset) * (1 - Math.exp(-dt / 0.1));
  if (Math.abs(aim - frameOffset) < 0.002) frameOffset = aim;
  shownFrame = frame + frameOffset;
  const move = 1 - opening + opening * focus;
  const scale = 1 + (centerSize - 1) * move + (closeSize - centerSize) * dive * dive;
  const tilt = (-8 + mx * 8 + idle * 2) * (1 - move) + (-13 + 13 * smooth(0.38, 0.69, p)) * focus;
  const cy = centerY * move + (1 - move) * (my * 12 + idle * 4);
  if (!renderer?.draw(shownFrame, cy, tilt, scale, !flying)) {
    displayFrame(shownFrame);
    put(canvas, 'transform', 'translateY(' + cy + 'px) rotate(' + tilt + 'deg) scale(' + scale + ')');
  }
  put(flare, 'visibility', opening < 0.94 ? 'hidden' : '');
  if (!dragging && p < 0.4) {
    places.forEach(({ el }, i) => {
      const depth = [29, 24, 21, 32][i];
      put(el, '--rx', (paused ? 0 : mx * depth) + 'px');
      put(el, '--ry', (paused ? 0 : my * depth) + 'px');
    });
  }
  if ((!paused && p < 0.44) || frameOffset !== aim || (!resting && frame !== Math.round(frame))) requestTick();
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
      frame = { source: await createImageBitmap(image, x, y, w, h, { premultiplyAlpha: 'premultiply' }), x, y };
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
// Motion between neighbouring renders, measured offline: it lets the camera turn smoothly between them.
if (renderer) {
  const motionMap = new Image();
  motionMap.fetchPriority = 'low';
  motionMap.src = 'assets/camera/motion.webp';
  motionMap
    .decode()
    .then(() => {
      if (renderer?.motion(motionMap)) requestTick();
    })
    .catch(() => {});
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
