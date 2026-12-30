{
const $ = id => document.getElementById(id);
const { FOES, BOSS, STORY, MUTTER, LEVELS } = Level;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const DT = 1 / 60, GRAV = 40, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pick = a => a[Math.random() * a.length | 0];
const FONT = '"Jersey 10", "Courier New", monospace';

// ---------------------------------------------------------------- scene
const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, alpha: true });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const sky = stops => Art.tex(4, (g, w, h) => { const s = g.createLinearGradient(0, 0, 0, h); stops.forEach(c => s.addColorStop(...c)); g.fillStyle = s; g.fillRect(0, 0, w, h); }, 256);
const desktopTheme = (pipe, tiles) => ({ sky: null, fog: 0xcdd6ff, hemi: [0xffffff, 0xb5c0ef, 2], sun: 1.9, tiles, back: [], ember: 0xffffff, pipe });
const THEMES = {
  dial: desktopTheme(0x00a486, ['winTop', 'winDirt', 'winTop']),
  inbox: desktopTheme(0x3351b0, ['corpTop', 'corpDirt', 'winTop']),
  update: desktopTheme(0x239844, ['ircTop', 'ircDirt', 'winTop']),
  office: desktopTheme(0x903aaa, ['winTop', 'ircDirt', 'corpHard']),
  hell: { sky: sky([[0, '#3d0a2b'], [.3, '#8d1638'], [.55, '#dd3b37'], [.75, '#ff8440'], [1, '#ffc061']]), fog: 0xe2503a, hemi: [0xffe2cf, 0x8a2f4a, 2.1], sun: 2.3, tiles: ['top', 'dirt', 'hard'], back: ['racks', 'peaks', 'smoke', 'lava'], ember: 0xffd58a, pipe: 0x1fb5a8 },
  subnet: { sky: sky([[0, '#071a24'], [1, '#14455a']]), fog: 0x0f3444, hemi: [0xd8fbff, 0x1f5a6b, 2], sun: 1.7, tiles: ['subTop', 'subDirt', 'subHard'], back: ['subWall'], ember: 0x7dffcf, pipe: 0xff8a3c },
  cloud: { sky: sky([[0, '#2f7fd6'], [.45, '#7cc0f2'], [.75, '#ffe3cf'], [1, '#ffc7a8']]), fog: 0xbfe0f7, hemi: [0xffffff, 0xa9c4ea, 2.5], sun: 2.2, tiles: ['cloudTop', 'cloudDirt', 'cloudHard'], back: ['fluff'], ember: 0xffffff, pipe: 0x2a66d9 },
  mirc: { sky: null, fog: 0xe7efff, hemi: [0xffffff, 0xb5c0ef, 2], sun: 1.9, tiles: ['winTop', 'winDirt', 'winTop'], back: [], ember: 0xffffff, pipe: 0x284bd4 },
  irc: { sky: sky([[0, '#000000'], [1, '#0b0b2e']]), fog: 0x05050f, hemi: [0xe8ecff, 0x3a3a8a, 2.2], sun: 1.9, tiles: ['ircTop', 'ircDirt', 'ircHard'], back: ['ircWall'], ember: 0x55ffff, pipe: 0xc030c0 },
  corp: { sky: sky([[0, '#5d5a48'], [1, '#a99a74']]), fog: 0x8d8264, hemi: [0xfffbe8, 0x7a7258, 2.1], sun: 1.6, tiles: ['corpTop', 'corpDirt', 'corpHard'], back: ['corpWall'], ember: 0xfff6d8, pipe: 0x3a6ea5 },
  prod: { sky: sky([[0, '#0d060c'], [.55, '#3a0b16'], [.8, '#b3261f'], [1, '#ff7a2a']]), fog: 0x5a0f17, hemi: [0xffd9c4, 0x7a1f28, 1.9], sun: 1.9, tiles: ['prodTop', 'prodDirt', 'prodHard'], back: ['prodWall', 'lava'], ember: 0xff7a2a, pipe: 0x7d5a69 },
};
scene.fog = new THREE.Fog(0xe2503a, 38, 120);
const camera = new THREE.PerspectiveCamera(28, 1, 1, 220);
const hemi = new THREE.HemisphereLight(0xffe2cf, 0x8a2f4a, 2.1); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff0d8, 2.3);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 18, bottom: -16, near: 1, far: 60 });
scene.add(sun, sun.target);

const box = new THREE.BoxGeometry(1, 1, 1), M = o => new THREE.MeshLambertMaterial(o), T = Art.tiles;
const mats = { top: M({ map: T.top }), dirt: M({ map: T.dirt }), hard: M({ map: T.hard }), brick: M({ map: T.brick }), alert: M({ map: T.alert, emissive: 0x6b3a00 }), used: M({ map: T.used }), pipe: M({ color: 0x1fb5a8 }), pipeLip: M({ color: 0x3fdcc9 }), dark: M({ color: 0x3a2741 }), steel: M({ color: 0xaab0c0 }) };
const lavaMat = new THREE.MeshBasicMaterial({ map: T.lava });
T.lava.wrapS = T.lava.wrapT = THREE.RepeatWrapping;

let worldG;                       // everything that is rebuilt on restart
const add = (o, x = 0, y = 0, z = 0, p = worldG) => { o.position.set(x, y, z); p.add(o); return o; };
function boxMesh(mat, w, h, d, shadow = true) { const m = new THREE.Mesh(box, mat); m.scale.set(w, h, d); m.castShadow = shadow; m.receiveShadow = true; return m; }
function instanced(mat, list, d = 1, parent = worldG) {
  const m = new THREE.InstancedMesh(box, mat, list.length), o = new THREE.Object3D();
  list.forEach(([x, y, z = 0, sx = 1, sy = 1, sz = d], i) => { o.position.set(x + .5, y + .5, z); o.scale.set(sx, sy, sz); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
  m.castShadow = m.receiveShadow = true; m.frustumCulled = false; parent.add(m); return m;
}

// Text on canvas: speech, floaters, billboards.
const textCache = new Map();
function textTex(text, { bg, fg = '#2a0a1e', size = 30, wrap = 18, tail } = {}) {
  const key = [touch, text, bg, fg, size, wrap, tail].join('|'); if (textCache.has(key)) return textCache.get(key);
  if (touch) text = text.replace('press down', 'stick down').replace('press X', 'tap Throw');
  const lines = []; for (const para of text.split('\n')) { let l = ''; for (const w of para.split(' ')) { if (l && (l + ' ' + w).length > wrap) { lines.push(l); l = w; } else l = l ? l + ' ' + w : w; } lines.push(l); }
  const c = document.createElement('canvas'), g = c.getContext('2d'), f = `${size *= 1.32}px ${FONT}`, lh = size * .84, pad = bg ? 13 : 6;
  g.font = f; const w = Math.ceil(Math.max(...lines.map(l => g.measureText(l).width))) + pad * 2 + 4, h = Math.ceil(lines.length * lh + pad * 2), th = tail ? 12 : 0;
  c.width = w; c.height = h + th; g.font = f; g.textAlign = 'center'; g.textBaseline = 'middle';
  if (bg) { g.fillStyle = bg; g.fillRect(5, 0, w - 10, h); g.fillRect(0, 5, w, h - 10); if (tail) { g.fillRect(w / 2 - 8, h, 16, 5); g.fillRect(w / 2 - 3, h + 5, 7, 6); } }
  lines.forEach((l, i) => { const y = pad + lh * (i + .54); if (!bg) { g.lineWidth = 7; g.lineJoin = 'round'; g.strokeStyle = '#2a0a1e'; g.strokeText(l, w / 2, y); } g.fillStyle = fg; g.fillText(l, w / 2, y); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter;
  const r = { t, w: c.width / 62, h: c.height / 62 }; textCache.set(key, r); return r;
}
let textScale = 1;
function label(text, opt) {
  const r = textTex(text, opt), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: r.t, depthTest: false, depthWrite: false, fog: false, transparent: true }));
  s.renderOrder = 10; s.center.set(.5, 0); s.userData = r; s.scale.set(r.w * textScale, r.h * textScale, 1); return s;
}

// ---------------------------------------------------------------- backdrop (built once)
const lavaSea = new THREE.Mesh(new THREE.PlaneGeometry(420, 90), new THREE.MeshBasicMaterial({ map: T.lava.clone() }));
lavaSea.material.map.repeat.set(70, 15); lavaSea.rotation.x = -Math.PI / 2; lavaSea.position.set(110, -1.6, -47);
const back = {}; for (const k of ['racks', 'peaks', 'smoke', 'lava', 'subWall', 'fluff', 'prodWall', 'ircWall', 'corpWall']) scene.add(back[k] = new THREE.Group()); back.lava.add(lavaSea);
{
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const racks = [1, 2, 3].map(i => new THREE.MeshBasicMaterial({ map: Art.rack(i * 977), color: 0xc2bdd2 }));
  racks.forEach((m, k) => {
    const list = [];
    for (let x = -30 + k * 4; x < 250; x += 9 + rnd() * 9) { const h = 7 + rnd() * 9; list.push([x, -2 + h / 2, -13 - rnd() * 14, 3.2, h, 3]); }
    const im = instanced(m, list, 1, back.racks); im.castShadow = im.receiveShadow = false;
  });
  // Volcanoes: cones with a lit crater, pale with distance.
  for (let i = 0; i < 13; i++) {
    const h = 14 + rnd() * 16, g = new THREE.Group();
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(h * .16, h * 1.05, h, 7), M({ color: 0x5b1230, flatShading: true })); cone.position.y = h / 2;
    const mouth = new THREE.Mesh(new THREE.CylinderGeometry(h * .165, h * .23, h * .07, 7), new THREE.MeshBasicMaterial({ color: 0xffb13d, fog: false })); mouth.position.y = h * .975;
    g.add(cone, mouth); g.position.set(-50 + i * 27 + rnd() * 9, -3, -62 - rnd() * 14); back.peaks.add(g);
  }
  // The cloud, on fire.
  const cl = []; for (let i = 0; i < 26; i++) { const x = -20 + i * 10.5 + rnd() * 4, y = 12 + rnd() * 6, z = -18 - rnd() * 16; for (let j = 0; j < 5; j++) cl.push([x + j * 1.5 - 3, y + (j % 2) * .6, z, 2.4, 1.3 + (j === 2 ? 1.4 : j % 2 * .7), 2]); }
  instanced(M({ color: 0x6d2145, emissive: 0x3a0d22 }), cl, 1, back.smoke).castShadow = false;
  // 1-2: a wall of racks right behind the cabling. 1-4: black towers over the lava.
  const wall = (g, seeds, pal, f, bright) => seeds.forEach((sd, k) => { const l = []; f(l, k); const im = instanced(new THREE.MeshBasicMaterial({ map: Art.rack(sd, pal), color: bright }), l, 1, g); im.castShadow = im.receiveShadow = false; });
  wall(back.subWall, [31, 77, 1234], ['#12303f', '#1c4a5c', '#0a1e2a'], (l, k) => { for (let i = -6; i < 40; i++) l.push([i * 7.2 + k * 2.4, 5, -7 - (i * 7 + k) % 3, 2.2, 22, 1]); }, 0xffffff);
  const cable = []; for (let i = -4; i < 60; i++) for (let j = 0; j < 3; j++) cable.push([i * 4, 10.4 - j * .5 + ((i + j) % 2) * .16, -5.6, 4.1, .16, .16]); instanced(M({ color: 0xe8763c }), cable, 1, back.subWall).castShadow = false;
  wall(back.prodWall, [55, 991], ['#241119', '#4a1a26', '#12080d'], (l, k) => { for (let i = -4; i < 30; i++) { const h = 9 + rnd() * 12; l.push([i * 8 + k * 4 + rnd(), -3 + h / 2, -9 - k * 6 - rnd() * 3, 3.6, h, 3]); } }, 0xffffff);
  // Corporate: cubicles, beige boxes, one window nobody can open.
  { const wl = [], cu = [], sc = [], tr = [], li = []; for (let x = 90; x < 182; x += 6) { wl.push([x, 6, -9, 6, 26, .4]); cu.push([x, 2.4, -6, 5.4, 3.4, .3], [x + 2.8, 2.4, -4.8, .25, 3.4, 2.4]); tr.push([x - .6, 4.35, -5.4, 1.7, 1.4, 1]); sc.push([x - .6, 4.4, -4.86, 1.3, .95, .06]); li.push([x, 11.4, -6, 3.6, .22, 1.2]); }
    for (const [c, l, glow] of [[0xb3a67f, wl], [0x6f8791, cu], [0xd8d0ba, tr], [0x4fa3ff, sc, 1], [0xfffbe0, li, 1]]) { const im = instanced(glow ? new THREE.MeshBasicMaterial({ color: c }) : M({ color: c }), l, 1, back.corpWall); im.castShadow = false; } }
  // 1-3: a cloud sea below, banks behind, and yes, racks sticking out of it.
  const fl = []; for (let i = 0; i < 150; i++) { const z = -5 - rnd() * 55, x = -40 + rnd() * 300, w = 4 + rnd() * 8; fl.push([x, -5.5 + z * .035, z, w, 2 + rnd() * 3, 4], [x + w * .2, -3.6 + z * .035, z, w * .5, 2 + rnd() * 2, 3]); }
  for (let i = 0; i < 22; i++) { const x = -20 + i * 12 + rnd() * 5, y = 5 + rnd() * 9, z = -16 - rnd() * 22; for (let j = 0; j < 4; j++) fl.push([x + j * 1.6, y + (j % 2) * .6, z, 2.6, 1.3 + (j === 1 || j === 2 ? 1 : 0), 2]); }
  instanced(M({ color: 0xffffff, emissive: 0x8fb4d8 }), fl, 1, back.fluff).castShadow = false;
  wall(back.fluff, [404, 808], ['#5b7fb0', '#7f9fca', '#456897'], (l, k) => { for (let i = 0; i < 13; i++) { const h = 8 + rnd() * 7; l.push([-20 + i * 19 + k * 9, -4 + h / 2, -20 - rnd() * 10, 3.4, h, 3]); } }, 0xffffff);
}
const EMB = 130, ember = new Float32Array(EMB * 3); for (let i = 0; i < EMB; i++) { ember[i * 3] = Math.random() * 44 - 22; ember[i * 3 + 1] = Math.random() * 18 - 3; ember[i * 3 + 2] = Math.random() * -9 + 2; }
const embers = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(ember, 3)), new THREE.PointsMaterial({ color: 0xffd58a, size: .11, fog: false, transparent: true, opacity: .8 }));
embers.frustumCulled = false; scene.add(embers);
// irssi, full screen, 80 columns of poor decisions.
function buildIrc() {
  const L1 = [['-!-', 'Topic for #hell: no lamers | no asking for ops | xdcc: /msg xdcc-07'], ['-!-', 'Irssi: Join to #hell was synced in 61 secs'], ['<acidburp>', 'anyone got the serial for winzip'], ['<xdcc-07>', '** 12 packs **  0 of 3 slots open, Queue: 214/250, Record: 11.2kB/s'], ['<xdcc-07>', '#1  1337x [2.1M]  totally_not_a_trojan.exe'], ['<xdcc-07>', '#2   402x [ 14M]  HACKERS.1995.TS.part01.rar (part02 missing)'], ['*', 'packetmonk slaps l33tkid around a bit with a large trout'], ['-!-', 'mode/#hell [+o packetmonk] by eggdrop'], ['<l33tkid>', 'can some1 teach me 2 hack hotmail'], ['-!-', 'l33tkid was kicked from #hell by eggdrop [no]'], ['<acidburp>', 'my mom picked up the phone, lost the whole download'], ['-!-', 'Netsplit irc.hell.example <-> irc.heck.example quits: @acidburp, +oldgregg, 212 more'], ['<phreakazoid>', 'free long distance if you whistle right'], ['<eggdrop>', 'on-call was last seen: asleep, 61 days ago'], ['<oldgregg>', 'uptime 1204 days, never patched, never will'], ['<packetmonk>', 'their vpn still has no MFA lol'], ['-!-', 'l33tkid [~l33t@dialup-14] has joined #hell'], ['<l33tkid>', 'sup'], ['-!-', 'mode/#hell [+b *!*@dialup-14] by eggdrop'], ['<acidburp>', 'brb recompiling kernel. see you thursday']];
  const t = Art.tex(1400, (g, w, h) => {
    g.fillStyle = '#04040a'; g.fillRect(0, 0, w, h); g.textBaseline = 'middle'; g.font = '34px VT323, monospace';
    g.fillStyle = '#1414a0'; g.fillRect(0, 0, w, 36); g.fillStyle = '#c8d4ff'; g.fillText('#hell on irc.hell.example: what is dead may never /quit', 12, 18);
    L1.forEach(([n, m], i) => { const y = 60 + i * 32; g.fillStyle = '#5c5c74'; g.fillText('03:' + String(14 + i).padStart(2, '0'), 12, y); g.fillStyle = n[0] === '-' ? '#4a78d8' : n[0] === '*' ? '#b04ab0' : ['#3aa0a0', '#3aa03a', '#b09a3a', '#b05a5a'][n.length % 4]; g.fillText(n, 96, y); g.fillStyle = n[0] === '-' ? '#3a7a8a' : '#8a8aa0'; g.fillText(m, 108 + g.measureText(n).width, y); });
  }, 700); t.magFilter = THREE.LinearFilter;
  for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(27, 13.5), new THREE.MeshBasicMaterial({ map: t, fog: false, color: 0x8c8c9c })); m.position.set(40 + i * 27.2, 7.2, -5); back.ircWall.add(m); }
}
let theme, themeName, zone;
function announce(title, message) {
  $('t-name').textContent = title;
  $('t-sub').textContent = message;
  const c = $('toast');
  c.classList.remove('go');
  void c.offsetWidth;
  c.classList.add('go');
}
const apps = {
  dial: 'Dial-Up Networking',
  inbox: 'Inbox - All Staff',
  update: 'Windows Update',
  office: 'Document1 - AutoSave',
};
function desktopStatus() {
  if (L.limit) {
    const left = Math.max(0, Math.ceil(S.time));
    const progress = Math.min(99, Math.floor(100 * (L.limit - left) / (L.limit - 15)));
    const done = S.mode === 'win' || S.mode === 'done' && S.phase;
    const caption = done ? 'Restart postponed' : 'Restart in ' + left + 's';
    if ($('reboot').textContent !== caption) {
      $('percent').textContent = 'Installing updates… ' + progress + '%';
      $('progress').style.width = progress + '%';
      $('reboot').textContent = caption;
    }
  }
  if (L.theme === 'inbox') {
    const info = 'Inbox  •  ' + S.replies + ' copies sent  •  Stomp to delete';
    if ($('copies').textContent !== info) $('copies').textContent = info;
  }
}
function stepPhone() {
  const cycle = S.clock % 8;
  const state = cycle < 4 ? 'on' : cycle < 5.6 ? 'ring' : 'off';
  if (S.line === state) return;
  S.line = state;
  $('desktop').dataset.line = state;
  $('carrier').textContent = { on: 'Connected • 56,000 bps', ring: 'RING! Get to solid ground!', off: 'NO CARRIER • Redialing…' }[state];
  if (state === 'ring') Sound.fx('page');
  if (state === 'off') Sound.fx('warn');
  if (state === 'on') Sound.fx('modem');
  for (const f of L.lifts) if (f.link) {
    f.gone = state === 'off';
    f.m.visible = !f.gone;
    f.m.children[0].material = matOf(state === 'ring' ? 0xff5522 : 0x27ee8e, true);
    if (f.gone && neo.on === f) { neo.on = null; neo.ground = false; }
  }
}
function replyAll(e) {
  // Copies are ordinary enemies. They cannot fork another thread.
  e.src.done = true;
  e.gone = true;
  worldG.remove(e.g, e.bubble);
  S.replies += 2;
  for (const dir of [-1, 1]) {
    const copy = makeFoe({ type: 'reply', x: e.x, y: e.y, extra: true });
    Object.assign(copy, { src: {}, on: true, dir, vy: 9, t: 0, said: null });
    foes.push(copy);
  }
  Sound.fx('mail');
  float('REPLY ALL! +2', e.x, e.y + 2.2, '#ff8ac8', 1.4, 32);
  siem('mail', 'Two more people would like to be removed.', 'bad');
}
function showChannel(z) {
  const i = L.zones.indexOf(z);
  $('room').textContent = 'mIRC - [' + z.channel + ' on HELLnet]';
  $('channels').replaceChildren(...L.zones.map(room => {
    const tab = document.createElement('span');
    tab.textContent = room.channel;
    if (room === z) tab.className = 'active';
    return tab;
  }));
  $('topic').textContent = '* ' + player + ' has joined ' + z.channel + ' • Topic: ' + (z.leads ? 'Stand on a pipe and press down to follow a lead.' : 'Nowhere left to run.');
  $('tip').textContent = (z.leads ? 'Lead ' + (i + 1) + '/3' : '3/3') + ' <@op> ' + z.clue;
  $('banter').textContent = z.banter;
}
function enterZone(z, quiet) {
  zone = z; if (z.theme !== themeName) applyTheme(z.theme); document.body.classList.toggle('irssi', z.theme === 'irc');
  document.body.classList.toggle('mirc', z.theme === 'mirc');
  if (z.channel) showChannel(z);
  if (z.sub && !quiet) announce(z.name, z.sub);
}
function applyTheme(n) {
  $('desktop').hidden = !apps[n];
  if (apps[n]) {
    $('desktop').dataset.app = n;
    $('appName').textContent = apps[n];
  }
  themeName = n; theme = THEMES[n]; scene.background = theme.sky; scene.fog.color.setHex(theme.fog); hemi.color.setHex(theme.hemi[0]); hemi.groundColor.setHex(theme.hemi[1]); hemi.intensity = theme.hemi[2]; sun.intensity = theme.sun;
  ['top', 'dirt', 'hard'].forEach((k, i) => { mats[k].map = T[theme.tiles[i]]; }); for (const k in back) back[k].visible = theme.back.includes(k);
  embers.material.color.setHex(theme.ember); mats.pipe.color.setHex(theme.pipe); mats.pipeLip.color.setHex(theme.pipe).offsetHSL(0, 0, .1);
}

// ---------------------------------------------------------------- neo
const NP = .068;
let player = 'neo';
const models = {};
const personalize = text => text.replace(/\bneo\b/g, player);
function makeResponder() {
  const g = new THREE.Group(), body = new THREE.Group(), mat = Art.lit.clone();
  function part(n, d, z = 0) {
    const m = Art.mesh(n, d, NP, mat);
    m.position.z = z;
    return m;
  }
  const limb = (n, d, len, x, y, z) => { const p = new THREE.Group(), m = part(n, d); m.position.y = -len * NP; p.add(m); p.position.set(x * NP, y * NP, z); body.add(p); return p; };
  g.add(body);
  const legs = [limb(player + 'Leg', 4, 6, -.4, 6, .16), limb(player + 'Leg', 4, 6, .2, 6, -.16)];
  const torso = part(player + 'Body', 7); torso.position.y = 5.5 * NP; body.add(torso);
  const head = new THREE.Group(); head.position.y = 13 * NP; body.add(head);
  const faces = {}; for (const f of FACES) { faces[f] = part(player + f, 9); faces[f].visible = false; head.add(faces[f]); }
  const arms = [limb(player + 'Arm', 3, 6, -.6, 12.6, .34), limb(player + 'Arm', 3, 6, -.6, 12.6, -.34)];
  const mug = part('neoMug', 4); mug.position.set(3 * NP, -7.5 * NP, 0); arms[0].add(mug);
  const headset = new THREE.Mesh(new THREE.TorusGeometry(.4, .05, 6, 14, Math.PI), new THREE.MeshBasicMaterial({ color: 0x3fdcc9 })); headset.rotation.y = Math.PI / 2; headset.position.set(-.08, .32, 0); headset.scale.set(.95, 1.12, 1); head.add(headset);
  return { g, body, head, legs, arms, faces, mug, headset, mat, turn: 0 };
}
const FACES = ['Head', 'Awake', 'Wired', 'Shades', 'Sleep']; let faceNow;
function selectPlayer(name) {
  player = name;
  $('responder').textContent = $('nick').textContent = player;
  for (const button of document.querySelectorAll('[data-player]')) {
    button.setAttribute('aria-pressed', button.dataset.player === player);
  }
  faceNow = null;
  $('face').replaceChildren(...FACES.map(f => {
    const icon = Art.icon(player + f, 60);
    icon.dataset.f = f;
    return icon;
  }));
  if (neo) {
    worldG.remove(neo.v.g);
    neo.v = models[player] ??= makeResponder();
    worldG.add(neo.v.g);
  }
}
for (const button of document.querySelectorAll('[data-player]')) {
  button.onclick = () => selectPlayer(button.dataset.player);
}
function setFace(v, f) { for (const k in v.faces) v.faces[k].visible = k === f; if (f !== faceNow) { faceNow = f; for (const c of $('face').children) c.classList.toggle('on', c.dataset.f === f); } }

// ---------------------------------------------------------------- state
let L, S, neo, foes, items, shots, bits, floats, boss, levelIdx = 0, zoom = 1, look = 1.5, camX = 9, camY = 6, lift = 0, apt, span = 16, halfW = 12;
let clockS = 3 * 3600 + 14 * 60 + 7;
const keys = { l: 0, r: 0, d: 0, j: 0, run: 0 }, press = { j: 0, x: 0 }; let lastDir = 1;
let best = 0; try { best = +localStorage.getItem('superhell.best') || 0; } catch {}

const logBox = $('siem');
function siem(src, msg, cls = '') {
  clockS += 1 + Math.random() * 9 | 0; const p = n => String(n).padStart(2, '0');
  if (document.body.classList.contains('irssi')) $('irc-t').textContent = [clockS / 3600 % 24 | 0, clockS / 60 % 60 | 0].map(p).join(':');
  const d = document.createElement('div'), t = document.createElement('time'), b = document.createElement('b');
  t.textContent = [clockS / 3600 % 24 | 0, clockS / 60 % 60 | 0, clockS % 60].map(p).join(':'); b.textContent = personalize(src);
  d.className = cls; d.append(t, ' ', b, ' ' + personalize(msg)); $('history').prepend(d.cloneNode(true));
  if ($('history').childElementCount > 100) $('history').lastChild.remove();
  logBox.append(d); while (logBox.children.length > 5) logBox.firstChild.remove();
}
const DETECTION_LOGS = 15;
const shown = {};
function hud() {
  if (apps[L.theme]) desktopStatus();
  if (shown.arm !== (neo.edr && L.trout ? 'Trout' : neo.edr ? 'Throw' : '')) { shown.arm = neo.edr && L.trout ? 'Trout' : neo.edr ? 'Throw' : ''; document.body.classList.toggle('armed', !!shown.arm); if (shown.arm) $('tThrow').textContent = shown.arm; }
  const v = { score: String(S.score).padStart(6, '0'), logs: (S.logs % DETECTION_LOGS) + '/' + DETECTION_LOGS, lives: '×' + S.lives, sla: Math.max(0, Math.ceil(S.time)) };
  if (shown.logs !== v.logs) $('meter').style.setProperty('--fill', (S.logs % DETECTION_LOGS) / DETECTION_LOGS * 100 + '%');
  for (const k in v) if (shown[k] !== v[k]) { $('h-' + k).textContent = v[k]; shown[k] = v[k]; }
  $('h-slaBox').classList.toggle('low', S.time < (L.limit ? 15 : 100));
  const bh = boss && boss.awake && !boss.dead && S.mode !== 'win' && S.mode !== 'done' ? Math.ceil(boss.hp / boss.max * 100) : -1; if (shown.bh !== bh) { shown.bh = bh; $('boss').hidden = bh < 0; $('bossBar').style.width = bh + '%'; }
  const buffs = [['OUT OF OFFICE', neo.pto, 10], ['WIRED', neo.wired, 10], ['GOOD QUERY', neo.query, 12]].filter(b => b[1] > 0);
  const key = buffs.map(b => b[0] + Math.ceil(b[1] * 4)).join(); if (shown.buffs !== key) { shown.buffs = key; $('buffs').innerHTML = buffs.map(b => `<span>${b[0]}<i style="width:${b[1] / b[2] * 100}%"></i></span>`).join(''); }
}
function float(text, x, y, fg = '#fff0c8', life = 1.1, size = 26) { const s = label(text, { fg, size, wrap: 26 }); s.renderOrder = 12; add(s, x, y, 2); floats.push({ s, t: life, life }); }
function points(n, x, y, why) { S.score += n; float((why ? why + '\n' : '') + '+' + n, x, y); }
function burst(x, y, color, n = 10, sp = 6, size = .16, basic = true) {
  if (calm) n = Math.min(n, 4);
  for (let i = 0; i < n; i++) { const c = Array.isArray(color) ? pick(color) : color, m = new THREE.Mesh(box, matOf(c, basic)); m.scale.setScalar(size * (.6 + Math.random() * .8)); add(m, x, y, .7); const a = Math.random() * 6.28; bits.push({ m, vx: Math.cos(a) * sp * Math.random(), vy: Math.sin(a) * sp * Math.random() + sp * .6, vz: Math.random() * 3, t: .5 + Math.random() * .5 }); }
}
const matC = {}; const matOf = (c, b) => matC[c + '' + b] ??= b ? new THREE.MeshBasicMaterial({ color: c, fog: false }) : M({ color: c });
const PARTY = [0x7dffcf, 0xffd23f, 0xff3ea5, 0xfff1dc, 0x3fdcc9];

// ---------------------------------------------------------------- world
function buildWorld() {
  if (worldG) { scene.remove(worldG); worldG.traverse(o => { if (o.isInstancedMesh) o.dispose(); }); }
  worldG = new THREE.Group(); scene.add(worldG); L = Level.build(levelIdx); themeName = null; enterZone(L.zones[0], true);
  instanced(mats.top, L.ground.map(x => [x, 1]), 3.4);
  const deep = []; for (const x of L.ground) for (let y = L.sky ? 0 : -16; y < 1; y++) deep.push([x, y]); if (!L.sky) for (let x = -16; x < 0; x++) for (let y = -16; y < 16; y++) deep.push([x, y]);
  instanced(mats.dirt, deep, 3.4); instanced(mats.hard, L.hard, 1.6);
  if (L.roof.length) instanced(mats.dirt, L.roof, 3.4).castShadow = false;
  // Lifts, spot instances, on-call rotations.
  for (const f of L.lifts) {
    const g = f.m = new THREE.Group(), w = f.w; add(boxMesh(f.spot ? matOf(0xffc928, false) : mats.steel, w, .34, 1.7), w / 2, -.17, 0, g); add(boxMesh(f.spot ? matOf(0xe8323c, false) : matOf(0x7dffcf, true), w - .3, .1, 1.74), w / 2, -.17, 0, g);
    if (f.link) g.children[0].material = matOf(0x27ee8e, true);
    else if (f.spot) add(label(f.tag, { fg: '#ffd23f', size: 17 }), w / 2, -.95, 1, g); else for (const s of [.3, w - .3]) add(boxMesh(mats.dark, .16, .3, 1.2), s, -.45, 0, g);
    f.x = f.x0; f.y = f.y0; f.st = 0; f.vy = 0; add(g, f.x, f.y);
  }
  for (const b of L.bars) { b.ms = Array.from({ length: b.n }, () => { const m = Art.mesh('pager', 4, .075); add(m, b.x, b.y, .3); return m; }); b.tag = add(label('ON-CALL ROTATION', { fg: '#ffd23f', size: 17 }), b.x, b.y + .65, 2); }
  for (const [a, b, quiet] of L.pits) {
    const w = b - a + 1, m = boxMesh(lavaMat, w, 17.4, 3, false); m.receiveShadow = false; add(m, a + w / 2, -8.4, 0);
    if (!quiet) add(label({ prod: 'PROD', irc: '/dev/null', corp: 'THE BASEMENT', inbox: 'DELETED ITEMS', update: 'ROLLBACK', office: 'RECYCLE BIN' }[(L.zones.find(q => a >= q.a && a <= q.b) || L).theme] || 'THE BACKLOG', { fg: '#ffd23f', size: 20 }), a + w / 2, 1, 2);
  }
  for (const b of L.blocks) { b.m = add(boxMesh(mats[b.kind], 1, 1, 1), b.x + .5, b.y + .5); b.bump = 0; }
  for (const p of L.pipes) {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(.84, .84, p.h, 20), mats.pipe), r = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.02, .55, 20), mats.pipeLip), h = new THREE.Mesh(new THREE.CylinderGeometry(.75, .75, .02, 20), new THREE.MeshBasicMaterial({ color: 0x0c3a3a }));
    for (const m of [c, r]) m.castShadow = m.receiveShadow = true;
    add(c, p.x + 1, 2 + p.h / 2); add(r, p.x + 1, 2 + p.h - .275); add(h, p.x + 1, 2 + p.h + .005);
    if (p.warp) p.marker = add(label(p.tag || (p.out ? 'EXIT\npress down' : '/var/log\npress down'), { bg: p.lead ? '#b3ddff' : '#7dffcf', size: 22, tail: 1 }), p.x + 1, 2 + p.h + 2.1, 1);
  }
  for (const l of L.logs) spawnLog(l);
  for (const k of L.tickets) { k.got = false; k.m = add(Art.mesh('ticket', 2, .085), k.x, k.y); }
  if (L.gate) { L.gate.m = add(boxMesh(matOf(0xe8323c, true), .5, 14, 1.4), L.gate.x + .5, 9); L.gate.tag = add(label('DC01 LOCKED\nneeds 3 service tickets', { bg: '#e8323c', fg: '#fff6ea', size: 24, wrap: 26, tail: 1 }), L.gate.x - 1.2, 6.4, 2); }
  L.boards = [];
  for (const [x, a, b] of L.signs) {
    const t = Art.tex(256, (g, w, h) => {
      g.fillStyle = '#fbe3d6'; g.fillRect(0, 0, w, h); g.fillStyle = '#8d1638'; g.fillRect(8, 8, w - 16, h - 16); g.fillStyle = '#fbe3d6'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `36px ${FONT}`;
      const ls = a.split('\n'); ls.forEach((l, i) => g.fillText(l, w / 2, 34 + i * 29)); g.fillStyle = '#ffd23f'; let fs = 74; do { fs -= 2; g.font = `${fs}px ${FONT}`; } while (g.measureText(b).width > w - 36); g.fillText(b, w / 2, ls.length > 1 ? 118 : 92);
    }, 150); t.magFilter = THREE.LinearFilter;
    L.boards.push(add(boxMesh(mats.dark, 6.4, 3.8, .3), x + 3, 9, -5.4)); L.boards.push(add(new THREE.Mesh(new THREE.PlaneGeometry(6.1, 3.55), new THREE.MeshBasicMaterial({ map: t })), x + 3, 9, -5.2));
    for (const s of [-2, 2]) L.boards.push(add(boxMesh(mats.dark, .25, 9, .25), x + 3 + s, 3, -5.5));
  }
  // Desk at the start, flag for the snapshot, uplink mast, bed.
  add(boxMesh(M({ color: 0xa0633c }), 2.6, .16, 1.3), 1.7, 3.05, -.9); for (const s of [.6, 2.8]) add(boxMesh(mats.dark, .14, 1, 1), s, 2.5, -.9);
  add(boxMesh(mats.dark, 1.3, .85, .14), 1.6, 3.75, -1.1); add(boxMesh(matOf(0x7dffcf, true), 1.14, .68, .02, false), 1.6, 3.76, -1.01);
  for (let i = 0; i < 5; i++) add(Art.mesh('coffee', 4, .035), .7 + i * .33, 3.13, -.45 + (i % 2) * .2);
  L.boards.push(add(label(L.desk, { bg: '#fbe3d6', size: 24, wrap: 30, tail: 1 }), 3.2, 5.1, 1));
  const cp = new THREE.Group(); add(cp, L.CHECK, 2, -.9); add(boxMesh(mats.steel, .14, 4, .14), 0, 2, 0, cp); L.flag = add(boxMesh(mats.used, 1.5, .9, .1), .8, 3.4, 0, cp); L.flagLabel = add(label('SNAPSHOT', { fg: '#fff0c8', size: 22 }), .8, 4.1, 0, cp);
  const X = L.POLE; if (!L.boss) { add(boxMesh(mats.hard, 1.4, 1, 1.6), X + .5, 2.5); add(boxMesh(mats.steel, .2, 11, .2), X + .5, 8);
  for (let i = 0; i < 9; i++) add(boxMesh(mats.dark, .8, .08, .08), X + .5, 3.6 + i * 1.1);
  const dish = new THREE.Mesh(new THREE.SphereGeometry(1.1, 14, 8, 0, 6.3, 0, 1.1), M({ color: 0xfbe3d6, side: THREE.DoubleSide })); dish.rotation.set(2.2, 0, -.5); add(dish, X + .5, 14);
  add(label('EXFIL UPLINK', { bg: '#e8323c', fg: '#fff6ea', size: 26 }), X + .5, 14.8, 1); }
  L.packets = Array.from({ length: 6 }, (_, i) => { const m = Art.mesh('packet', 3, .06); add(m, X + .5, 3 + i * 1.8, .3); m.visible = !L.boss; return m; });
  const bx = L.BED; add(boxMesh(M({ color: 0x8a5a34 }), 4, .5, 2), bx + 1, 2.45, -.4); add(boxMesh(M({ color: 0x8a5a34 }), .3, 2, 2), bx + 3, 3, -.4); add(boxMesh(M({ color: 0xfff6ea }), 3.7, .35, 1.8), bx + 1, 2.85, -.4); add(boxMesh(M({ color: 0xffffff }), .8, .3, 1.3), bx + 2.4, 3.15, -.4);
  L.blanket = add(boxMesh(M({ color: 0x4f86ad }), 2.4, .5, 2), bx + .4, 3.05, -.4); L.blanket.visible = false;
  add(label(L.bed, { bg: '#fbe3d6', size: 24, tail: 1 }), bx + 1, 4.7, 1);
  // The log room: walls of racks behind everything.
  if (isFinite(L.VAULT)) { const vm = new THREE.MeshBasicMaterial({ map: Art.rack(4242), fog: false }), v = []; for (let i = -8; i < 15; i++) v.push([L.VAULT + i * 2 + .5, 7, -4, 2, 26, .5]); const vv = instanced(vm, v); vv.castShadow = vv.receiveShadow = false;
  const side = []; for (let x = 1; x < 16; x++) for (let y = -4; y < 18; y++) side.push([L.VAULT - x, y], [L.VAULT + 20 + x, y]); instanced(mats.dirt, side, 3.4);
  add(label('/var/log', { fg: '#7dffcf', size: 44 }), L.VAULT + 10.5, 11.5, -1); }

  apt = { g: new THREE.Group(), y: 9, t: 0, cd: 1, state: L.boss ? 'none' : 'free', said: 0 }; boss = null;
  if (L.boss) return buildBoss();
  apt.m = Art.mesh('apt', 7, .115); apt.g.add(apt.m); add(apt.g, X + .5, 9, .55);
  if (L.apt.prop === 'hardhat') { const h = add(new THREE.Mesh(new THREE.SphereGeometry(.62, 12, 6, 0, 6.3, 0, 1.6), matOf(0xffc928, false)), 0, 1.85, 0, apt.m), rim = add(boxMesh(matOf(0xffc928, false), 1.5, .1, 1.3), 0, 1.86, .1, apt.m); h.castShadow = rim.castShadow = true; }
  if (L.apt.prop === 'crown') for (let i = -1; i < 2; i++) { add(boxMesh(matOf(0xffd23f, true), .3, .5, .3), i * .36, 2.35, 0, apt.m); add(boxMesh(matOf(0xffd23f, true), .36, .25, .5), i * .36, 2.15, 0, apt.m); }
  if (L.apt.prop === 'halo') { const h = add(new THREE.Mesh(new THREE.TorusGeometry(.5, .08, 6, 20), matOf(0xffd23f, true)), 0, 2.6, 0, apt.m); h.rotation.x = 1.3; }
  apt.b = add(label(L.apt.brag, { bg: '#2a0a1e', fg: '#ff8a8a', size: 26, tail: 1 }), 0, 2.8, 1, apt.g);
}
function buildBoss() {
  const B = L.boss; L.bridge = [];
  for (let x = B.from; x <= B.to; x++) { L.solid[x][1] = '#'; const m = add(boxMesh(x % 2 ? mats.steel : mats.dark, .98, .3, 2.6), x + .5, 1.85); L.bridge.push({ x, m, vy: 0 }); }
  add(boxMesh(mats.hard, 1.2, .9, 1.4), B.button + .5, 2.45, 0); L.button = add(new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, .4, 18), matOf(0xe8323c, true)), B.button + .5, 3.05, 0);
  $('bossName').textContent = B.office ? 'AutoSave • Disk health' : 'Context window';
  L.buttonLabel = add(label(B.office ? 'END TASK' : 'REVOKE\nAPI KEY', { bg: '#e8323c', fg: '#fff6ea', size: 26, tail: 1 }), B.button + .5, 3.9, 1);
  if (B.office) {
    L.buttonLabel.visible = false;
    L.lockWall = add(new THREE.Group(), B.button - 1, 2);
    for (let y = 0; y < L.H; y++) {
      add(boxMesh(matOf(y % 2 ? 0x412159 : 0xff72aa, true), .22, .95, 1.6), 0, y + .5, 0, L.lockWall);
    }
    L.lockLabel = add(label('LOCKED\nBeat AutoSave', { bg: '#412159', fg: '#fff6ea', size: 24, tail: 1 }), B.button + .5, 3.9, 1);
  }
  const g = new THREE.Group(), hp = B.office ? 6 : 8;
  boss = { g, m: Art.mesh(B.office ? 'autoSave' : 'boss', B.office ? 5 : 12, .15), x: B.to - 3.5, y: 2, vx: 0, vy: 0, w: 2.2, h: 3.1, hp, max: hp, inv: 0, t: 0, jump: 2, cd: 1.6, say: 3, awake: false, dead: false }; g.add(boss.m); add(g, boss.x, 2, 0);
}
function spawnLog(l) { l.m = add(Art.mesh('log', 2, .07), l.x, l.y); l.m.castShadow = false; l.x0 = l.x; l.y0 = l.y; l.got = false; }

function makeFoe(f) {
  const g = new THREE.Group(), e = { ...f, g, vx: 0, vy: 0, dir: -1, on: false, t: Math.random() * 6, state: 'walk', w: .8, h: .95, parts: [], y0: f.y }, P = 1 / 14;
  const foot = (x, z) => { const m = Art.mesh('foot', 4, P); add(m, x, 0, z, g); e.parts.push(m); return m; };
  const main = (n, d, y = 0, px = P) => { e.body = add(Art.mesh(n, d, px), 0, y, 0, g); };
  if (f.type === 'reply') { main('reply', 4, .12, .083); foot(-.22, .1); foot(.22, .1); }
  if (f.type === 'exception') { main('exception', 4, .12); foot(-.22, .1); foot(.22, -.1); }
  if (f.type === 'optimist') { main('optimist', 9, .1); foot(-.2, .12); foot(.2, -.12); e.h = 1; }
  if (f.type === 'cve') { main('shell', 9, .12); e.headM = add(Art.mesh('bugHead', 5, P), -.58, .12, 0, g); foot(-.25, .2); foot(.25, -.2); e.h = .8; }
  if (f.type === 'meeting') { main('meeting', 4); for (const s of [-1, 1]) { const w = new THREE.Group(), m = Art.mesh('wing', 2, P * 1.2); m.position.x = -.2; w.add(m); w.rotation.y = s > 0 ? Math.PI : 0; add(w, s * .5, .4, -.1, g); e.parts.push(w); } }
  if (f.type === 'exec') { main('exec', 6, .12, P * 1.15); foot(-.2, .1); foot(.2, -.1); e.h = 1.25; }
  if (f.type === 'agent') { main('agent', 8, 0, P * 1.1); e.h = 1; e.halo = add(new THREE.Mesh(new THREE.TorusGeometry(.75, .04, 6, 24), new THREE.MeshBasicMaterial({ color: 0xff3ea5 })), 0, .5, 0, g); }
  if (f.type === 'ransom') { main('ransom', 8, 0, P * 1.1); e.h = 1.05; e.w = .95; e.spiky = true; }
  if (f.type === 'shadow') { main('shadow', 8, 0, P * 1.1); e.shy = add(Art.mesh('shadowShy', 8, P * 1.1), 0, 0, 0, g); e.h = 1.1; e.spiky = true; }
  if (f.type === 'auditor') { main('auditor', 6, .12, P * 1.1); foot(-.2, .1); foot(.2, -.1); e.h = 1.25; e.x0 = f.x; }
  if (f.type === 'bill') { main('bill', 9, 0, P * 1.1); e.h = .9; e.w = 1; }
  if (f.type === 'eggdrop') { main('eggdrop', 9, .12); foot(-.2, .12); foot(.2, -.12); e.h = 1.05; }
  if (f.type === 'xdcc') { main('xdcc', 10, 0, P * 1.05); e.h = 1; }
  if (f.type === 'cab') { main('cab', 5, .12, P * 1.25); foot(-.28, .1); foot(.28, -.1); e.h = 1.3; e.w = 1.1; e.hp = 2; }
  if (f.type === 'kerb') { main('kerb', 7, 0, P * 1.1); e.h = .95; e.w = 1; }
  if (f.type === 'phish') { main('phish', 7, 0, P * 1.2); e.h = 1.4; e.spiky = true; e.state = 'pipe'; g.visible = false; }
  e.bubble = label(pick(FOES[f.type].say), { bg: FOES[f.type].threat >= 5 ? '#ffd23f' : '#fff6ea', size: 25, tail: 1 }); e.bubble.visible = false; worldG.add(e.bubble);
  add(g, e.x, e.y); return e;
}
function spawnFoes() {
  if (foes) for (const e of foes) { worldG.remove(e.g, e.bubble); if (e.cages) worldG.remove(e.cages); }
  foes = L.foes.filter(f => !f.done).map(f => Object.assign(makeFoe(f), { src: f }));
  for (const p of L.pipes) if (p.phish && !p.done) foes.push(Object.assign(makeFoe({ type: 'phish', x: p.x + 1, y: 2 + p.h - 1.6 }), { pipe: p, src: p }));
}
// `carry` keeps score, lives and power-ups when walking on to the next level.
function newGame(i = 0, carry = null) {
  levelIdx = i; const kit = carry && { big: neo.big, edr: neo.edr };
  S = { mode: 'play', wrongLeads: 0, replies: 0, score: carry ? carry.score : 0, logs: 0, caught: 0, lives: carry ? carry.lives : 3, time: LEVELS[i].limit || 300, check: false, streak: 0, streakT: 0, bestStreak: 0, types: {}, detections: 0, t: 0, warned: false, clock: 0, billT: 2, deaths: 0 };
  foes = null; items = []; shots = []; bits = []; floats = []; zoom = 1; buildWorld(); placeNeo(5, 2); if (kit) Object.assign(neo, kit); spawnFoes(); logBox.textContent = ''; $('history').replaceChildren();
  siem('pager', `P1 opened: ${L.id} ${L.name}. assigned to: neo`, 'bad'); camX = 9; document.body.classList.remove('sleep', 'owned');
}
function placeNeo(x, y) {
  const v = models[player] ??= makeResponder(); worldG.add(v.g); v.g.rotation.set(0, 0, 0); v.g.position.z = 0; v.g.visible = true; v.body.rotation.set(0, 0, 0); v.body.position.set(0, 0, 0);
  neo = { v, x, y, vx: 0, vy: 0, w: .66, h: 1.05, dir: 1, ground: true, big: false, edr: false, wired: 0, query: 0, pto: 0, inv: 0, coy: 0, buf: 0, idle: 0, on: null, combo: 0, size: .64, walk: 0, throwT: 0 };
}

// ---------------------------------------------------------------- physics
const at = (x, y) => { const tx = Math.floor(x), ty = Math.floor(y); return tx < 0 || tx >= L.W ? 'X' : ty < 0 ? null : (L.solid[tx][ty] || null); };
// Moves an axis-aligned body (x centre, y feet) and reports what it ran into.
function move(e, dt) {
  const r = { wall: 0, floor: false, head: null }, hw = e.w / 2, eps = .001;
  e.x += e.vx * dt;
  const side = e.vx > 0 ? 1 : -1;
  for (let y = e.y + eps; ; y = Math.min(y + .9, e.y + e.h - eps)) {
    if (at(e.x + hw * side, y)) { e.x = side > 0 ? Math.floor(e.x + hw) - hw - eps : Math.floor(e.x - hw) + 1 + hw + eps; r.wall = side; break; }
    if (y >= e.y + e.h - eps) break;
  }
  e.y += e.vy * dt;
  if (e.vy <= 0) { for (const x of [e.x - hw + eps, e.x, e.x + hw - eps]) if (at(x, e.y)) { e.y = Math.floor(e.y) + 1; e.vy = 0; r.floor = true; break; } }
  else {
    const ty = e.y + e.h, c = [e.x, e.x - hw + eps, e.x + hw - eps].find(x => at(x, ty));
    if (c !== undefined) { r.head = at(c, ty); r.headAt = [Math.floor(c), Math.floor(ty)]; e.y = Math.floor(ty) - e.h - eps; e.vy = 0; }
  }
  return r;
}
const hit = (a, b, m = 0) => Math.abs(a.x - b.x) < (a.w + b.w) / 2 - m && a.y < b.y + b.h - m && b.y < a.y + a.h - m;

// ---------------------------------------------------------------- rewards
function getLog(x, y) {
  const n = S.logs++, own = L.story, s = n < own.length ? own[n] : STORY[(n - own.length + L.i * 13) % STORY.length]; siem(s[0], s[1]);
  S.streak = S.streakT > 0 ? S.streak + 1 : 1; S.streakT = 1.3; S.bestStreak = Math.max(S.bestStreak, S.streak); S.score += 50 + S.streak * 10;
  Sound.fx('log', S.streak - 1); burst(x, y, 0x7dffcf, 5, 4, .1);
  if (S.streak === 5) float('CORRELATING...', neo.x, neo.y + 2.2, '#7dffcf'); if (S.streak === 9) float('TRUE POSITIVE!', neo.x, neo.y + 2.4, '#ffd23f', 1.4, 34);
  if (S.streak === 15) float('THE TIMELINE MAKES SENSE!!', neo.x, neo.y + 2.4, '#ff8ac8', 1.8, 34);
  if (S.logs % DETECTION_LOGS === 0) {   // enough evidence to fire a detection: contains everything on screen that can be contained
    S.detections++; S.score += 1000; Sound.fx('detect'); flash('#7dffcf'); burst(neo.x, neo.y + 1.5, PARTY, 34, 11, .2);
    float('DETECTION FIRED\n+1000', neo.x, neo.y + 3, '#7dffcf', 1.8, 40); siem('siem.alert', `rule fired: "neo was right" (${S.logs} events)`, 'good');
    for (const e of foes) if (e.on && !e.dead && !e.spiky && e.g.visible && Math.abs(e.x - neo.x) < 9) capture(e, 'AUTO-CONTAINED');
  }
}
function capture(e, why) {
  if (e.dead || e.gone) return; e.dead = true; e.t = 0; e.src.done = true; e.bubble.visible = false; const F = FOES[e.type];
  if (!e.extra) S.caught++; S.types[e.type] = (S.types[e.type] || 0) + 1;
  const g = new THREE.Group(); for (const z of [-.5, .5]) add(Art.mesh('cage', 1.5, .075), 0, 0, z, g); add(g, e.x, e.y - .1); e.cages = g; g.scale.setScalar(1.5); burst(e.x, e.y + .5, PARTY, 8, 6, .13);
  if (e.type === 'kerb') burst(e.x, e.y + .5, [0xff5a1c, 0xffd23f, 0xff8b2b], 22, 8, .2);
  const mult = Math.min(8, 2 ** neo.combo); points(F.pts * mult, e.x, e.y + 1.4, why || (mult > 1 ? `CONTAINED x${mult}` : 'CONTAINED')); neo.combo++;
  siem('edr.isolate', `contained ${F.name}: "${e.said || F.say[0]}"`, 'good'); Sound.fx('capture');
}
function flash(c) { if (calm) return; const f = $('flash'); f.style.background = c; f.style.transition = 'none'; f.style.opacity = .4; requestAnimationFrame(() => requestAnimationFrame(() => { f.style.transition = 'opacity .5s'; f.style.opacity = 0; })); }
const ITEMS = {
  coffee: { fx: 'coffee', text: 'CAFFEINATED', log: 'cup #11. vision returning', go: () => { neo.big = true; } },
  edr: { fx: 'edr', text: 'EDR DEPLOYED\npress X to isolate', log: 'sensor coverage: 100% (of neo)', go: () => { neo.big = neo.edr = true; } },
  energy: { fx: 'energy', text: 'WIRED', log: 'heart rate 164. this is fine', go: () => { neo.wired = 10; } },
  query: { fx: 'query', text: 'THE QUERY WORKED\nFIRST TRY', log: 'returned results in 0.2s. suspicious', go: () => { neo.query = 12; } },
  pto: { fx: 'edr', text: 'PTO APPROVED', log: 'auto-reply enabled. nobody can hurt you', go: () => { neo.pto = 10; } },
  backup: { fx: 'backup', text: 'TESTED BACKUP\n+1', log: 'restore verified. someone cared', go: () => { S.lives++; } },
};
const TROUT = { fx: 'edr', text: 'A LARGE TROUT\npress X to slap', log: '/slap * enabled', go: () => { neo.big = neo.edr = true; } };
function takeItem(it) { const I = it.type === 'edr' && L.trout ? TROUT : ITEMS[it.type]; it.dead = true; worldG.remove(it.m); I.go(); Sound.fx(I.fx); S.score += 1000; float(I.text, neo.x, neo.y + 2, '#ffd23f', 1.8, 32); burst(neo.x, neo.y + 1, PARTY, 20, 8, .16); siem('neo', I.log, 'good'); }
function hitBlock(b) {
  if (b.used) { Sound.fx('bump'); return; }
  b.bump = 1;
  for (const e of foes) if (e.on && !e.dead && Math.abs(e.x - b.x - .5) < 1 && Math.abs(e.y - b.y - 1) < .3) capture(e, 'KNOCKED OFF');
  if (b.has === 'log') { const m = Art.mesh('log', 2, .07); add(m, b.x + .5, b.y + 1); bits.push({ m, vx: 0, vy: 11, vz: 0, t: .4, keep: 1 }); getLog(b.x + .5, b.y + 1.5); }
  else if (b.has) {
    const type = b.has === 'power' ? (neo.big ? 'edr' : 'coffee') : b.has, m = Art.mesh(type === 'edr' && L.trout ? 'trout' : type, 5, .075); add(m, b.x + .5, b.y + .1);
    items.push({ type, m, x: b.x + .5, y: b.y + .1, rise: b.y + 1, vx: 0, vy: 0, w: .7, h: .8, t: 0 }); Sound.fx('sprout');
  } else if (neo.big) { b.gone = true; L.solid[b.x][b.y] = null; b.m.visible = false; Sound.fx('smash'); burst(b.x + .5, b.y + .5, [0xb3263a, 0xffd9b0], 14, 8, .26, false); S.score += 50; siem('fw.config', 'rule removed. nobody noticed'); return; }
  else { Sound.fx('bump'); return; }
  if (--b.n <= 0) { b.used = true; b.m.material = mats.used; }
}
function hurt(why) {
  if (neo.inv > 0 || neo.pto > 0 || S.mode !== 'play') return;
  if (neo.big) { neo.edr ? neo.edr = false : neo.big = false; neo.inv = 1.8; Sound.fx('hurt'); flash('#e8323c'); float(neo.big ? 'EDR LOST' : 'CAFFEINE CRASH', neo.x, neo.y + 2, '#ff8a8a'); siem('neo', why, 'bad'); }
  else die(why);
}
const CAUSE = ['root cause: human (you)', 'lessons learned: none', 'time to detect: immediate. time to respond: never', 'blameless postmortem: it was neo', 'recommendation: more training', 'impact: neo. scope: the entire shift'];
function die(why) {
  if (S.mode !== 'play') return; S.mode = 'dying'; S.t = 0; S.deaths++; S.lives--; neo.vy = 13; neo.vx = 0; neo.on = null; S.shake = calm ? 0 : .35;
  Sound.music(null); Sound.fx('owned'); flash('#e8323c'); siem('neo', why, 'bad'); burst(neo.x, neo.y + .7, [0xe8323c, 0x4f86ad, 0xe9bd9c], 26, 10, .15, false);
  $('own-why').textContent = why; $('own-rca').textContent = personalize(pick(CAUSE)); $('own-left').textContent = S.lives === 1 ? 'Restoring from the last backup' : S.lives > 0 ? `Restoring from backup. ${S.lives} left` : 'No backups left'; document.body.classList.add('owned'); buzz(90);
}
function resetSpot(f) {
  f.st = 0;
  f.vy = 0;
  f.gone = false;
  f.y = f.py = f.y0;
  f.ddy = 0;
  f.m.position.set(f.x, f.y, 0);
}
function respawn() {
  document.body.classList.remove('owned');
  for (const f of L.lifts) if (f.spot) resetSpot(f);
  if (L.boss?.office && !boss.dead) Object.assign(boss, { jump: 2, cd: 1.6, say: 3 });
  if (boss && !boss.dead) Object.assign(boss, { hp: boss.max, awake: false, x: L.boss.to - 3.5, y: 2, vy: 0, inv: 0 }); for (const x of shots) worldG.remove(x.m); shots = [];
  for (const b of L.blocks) if ((['power', 'coffee'].includes(b.has) || (L.boss?.office && b.has === 'edr')) && b.used) { b.used = false; b.n = b.n0; b.m.material = mats[b.kind]; }
  for (const i of items) worldG.remove(i.m); items = []; S.time = L.limit || Math.max(S.time, 200); S.warned = false; S.mode = 'play'; placeNeo(S.check ? L.CHECK + .5 : 5, 2); spawnFoes(); camX = neo.x + 4; tuneMusic();
}

// ---------------------------------------------------------------- simulation
function tuneMusic() { if (S.mode === 'play') Sound.music(neo.pto > 0 ? 'pto' : zone.music || (zone.theme === 'hell' ? 'level' : zone.theme), S.time < (L.limit ? 15 : 100) ? 1.25 : boss && boss.awake && !boss.dead ? 1.12 : neo.wired > 0 ? 1.15 : 1); }
function enterPipe(p) {
  S.mode = 'pipe'; S.t = 0; S.pipe = p;
  Sound.fx(p.fx || 'pipe');
  if (p.lead) siem('mIRC', 'Checking lead: ' + p.lead);
  else siem(p.tag ? 'ssh' : 'vpn.auth', p.tag ? 'connecting: ' + p.tag.split('\n').join(' ').replace(' press down', '') : p.out ? 'session closed' : 'tunnel up. split tunnelling: regrettably');
}
function exitPipe(p) {
  [neo.x, neo.y] = p.warp;
  neo.vy = 0; S.mode = 'play'; camX = neo.x;
  if (!p.lead) { Sound.fx('pipe'); return; }
  neo.ground = false; neo.coy = neo.buf = 0;
  enterZone(L.zones.find(z => neo.x >= z.a && neo.x <= z.b));
  if (p.deadEnd) {
    S.wrongLeads++;
    if (!p.ruledOut) {
      p.ruledOut = true;
      worldG.remove(p.marker);
      p.marker = add(label(p.lead + '\nDEAD END', { bg: '#ffc0c0', size: 22, tail: 1 }), p.x + 1, 4.1 + p.h, 1);
    }
    Sound.fx('warn');
    announce('WHOOPS, WRONG LEADDD!', p.lead + ' was a dead end. Back to #help!');
    siem('ChanServ', p.lead + ' ruled out. Rejoining #help.', 'bad');
  } else {
    Sound.fx('ticket');
    siem('ChanServ', p.lead + ' confirmed.', 'good');
    float('LEAD CONFIRMED', neo.x, neo.y + 1, '#7dffcf');
  }
}
function stepNeo(dt) {
  const n = neo, ax = keys.r && keys.l ? lastDir : keys.r - keys.l, fast = keys.run || n.wired > 0, max = (fast ? 9.4 : 5.9) * (n.wired > 0 ? 1.18 : 1);
  for (const k of ['wired', 'query', 'pto', 'inv', 'throwT']) n[k] = Math.max(0, n[k] - dt);
  if (ax) { const turn = Math.sign(n.vx) !== ax && n.vx;
    // Snappy up to walking pace and through turns; the run still builds up on top of that.
    n.vx += ax * (turn ? (n.ground ? 95 : 62) : Math.abs(n.vx) < 5.9 ? (n.ground ? 52 : 38) : 24) * dt; n.dir = ax; if (Math.abs(n.vx) > max) n.vx = Math.sign(n.vx) * Math.max(max, Math.abs(n.vx) - 30 * dt); }
  else n.vx = Math.sign(n.vx) * Math.max(0, Math.abs(n.vx) - (n.ground ? 46 : 10) * dt);
  n.coy = n.ground ? .09 : n.coy - dt; n.buf = press.j ? .12 : n.buf - dt;
  if (n.buf > 0 && n.coy > 0) { n.vy = 18.7 + Math.min(1.4, Math.abs(n.vx) * .14); n.buf = n.coy = 0; n.ground = false; Sound.fx('jump'); }
  n.vy = Math.max(-21, n.vy - (n.vy > 0 && !keys.j ? 92 : GRAV) * dt); n.h = n.big ? 1.72 : 1.05;
  if (n.on) { n.x += n.on.ddx; if (n.vy <= 0) n.y = n.on.y; if (at(n.x + n.w / 2 * Math.sign(n.on.ddx), n.y + .3)) n.x -= n.on.ddx; }
  const feet = n.y, r = move(n, dt); if (r.wall) n.vx = 0;
  const was = n.on; n.on = null;
  if (n.vy <= 0 && !r.floor) {
    // The jumping pose extends the shoes beyond the body, especially after coffee.
    const reach = n.w / 2 + (n.big ? .16 : .08);
    for (const f of L.lifts) {
      if (f.gone || n.x + reach < f.x || n.x - reach > f.x + f.w) continue;
      if (feet < f.y - f.ddy - .12 || n.y > f.y + .02) continue;
      n.y = f.y; n.vy = 0; n.on = f;
      if (f.spot && !f.st) {
        f.st = .001;
        if (was !== f) Sound.fx('crumble');
      }
      break;
    }
  }
  n.ground = r.floor || !!n.on; if (n.ground) n.combo = 0;
  if (r.head && typeof r.head === 'object') hitBlock(r.head); else if (r.head) Sound.fx('bump');
  if (n.x < .4) { n.x = .4; n.vx = 0; }
  // idle: he nods off
  n.idle = ax || !n.ground || press.x || n.wired > 0 ? 0 : n.idle + dt;
  if (n.idle > 5 && (n.idle - 5) % 3 < dt) { Sound.fx('snore'); float('z Z z', n.x + .6, n.y + n.h, '#fff6ea', 1.6, 26); if (Math.random() < .5) float(pick(MUTTER), n.x, n.y + n.h + .8, '#fff0c8', 2.4, 24); }
  if (press.x && n.edr && shots.filter(s => s.mine).length < 3) { const m = L.trout ? Art.mesh('trout', 3, .06) : Art.mesh('packet', 4, .1); add(m, n.x, n.y + 1); shots.push({ mine: true, m, x: n.x + n.dir * .5, y: n.y + .9, vx: n.dir * 13, vy: 0, w: .35, h: .35, t: 1.6 }); n.throwT = .18; Sound.fx(L.trout ? 'slap' : 'throw'); }
  if (keys.d && n.ground) for (const p of L.pipes) if (p.warp && Math.abs(n.x - p.x - 1) < .65 && Math.abs(n.y - 2 - p.h) < .1) enterPipe(p);
  if (n.y < -1.5) { n.pto = n.inv = 0; die(L.fall); }
  if (!S.check && n.x > L.CHECK - .7 && n.x < L.VAULT) { S.check = true; L.flag.material = matOf(0x7dffcf, true); Sound.fx('snapshot'); float('SNAPSHOT TAKEN', L.CHECK, 6.6, '#7dffcf', 1.6, 32); siem('backup.job', 'snapshot of neo: ok', 'good'); }
  if (n.x > L.POLE - .1 && n.x < L.VAULT) grab();
}
// Platforms follow a clock, so their timing is the same on every attempt.
function stepLifts(dt) {
  S.clock += dt;
  if (L.theme === 'dial') stepPhone();
  for (const f of L.lifts) {
    const px = f.x, py = f.y;
    if (f.link) { f.ddx = f.ddy = 0; continue; }
    if (f.spot) {
      if (f.st) {
        f.st += dt;
        if (f.st > 4) { resetSpot(f); continue; }
        if (f.st > .75 && f.st < 2) {
          f.vy -= 26 * dt;
          f.y += f.vy * dt;
          if (!f.gone && f.y < f.y0 - 1) {
            f.gone = true;
            float(f.tag === 'PATCH' ? 'ROLLBACK' : f.tag === 'SPOT' ? 'RECLAIMED' : '*** quit (netsplit)', f.x + f.w / 2, f.y0, '#ffd23f');
          }
        }
      }
    } else { const k = .5 - .5 * Math.cos((S.clock / f.t + f.phase) * Math.PI * 2); f.x = f.x0 + f.dx * k; f.y = f.y0 + f.dy * k; }
    f.ddx = f.x - px; f.ddy = f.y - py; f.m.position.set(f.x + (f.st > 0 && f.st < .75 ? Math.sin(f.st * 70) * .05 : 0), f.y, 0);
  }
  for (const b of L.bars) b.ms.forEach((m, i) => { const a = S.clock * b.sp + b.phase, d = .6 * i + .3, x = b.x + Math.cos(a) * d, y = b.y + Math.sin(a) * d; m.position.set(x, y - .25, .3); if (i && Math.abs(x - neo.x) < .5 && y > neo.y - .1 && y < neo.y + neo.h + .1) hurt('was on call'); });
  if (L.bills && neo.x > L.bills[0] && neo.x < L.bills[1]) { S.billT -= dt; if (S.billT < 0) { S.billT = 3.4; const e = Object.assign(makeFoe({ type: 'bill', x: neo.x + halfW + 1, y: Math.max(2.2, neo.y + .15) }), { src: {}, extra: true, on: true }); foes.push(e); Sound.fx('bill'); } }
}
function hitBoss(n, x) {
  if (boss.dead || boss.inv > 0) return; boss.hp -= n; boss.inv = n > 1 ? 1 : .15; Sound.fx('bosshit'); burst(x, boss.y + 3, [0xff3ea5, 0xffffff], 12, 8, .18); float(n > 1 ? L.boss.office ? 'BAD SECTOR' : pick(['TOKENS LOST', 'CONTEXT TRUNCATED', 'HALLUCINATING']) : '-1', boss.x, boss.y + 3.6, '#ff8ac8', 1, 28);
  if (boss.hp > 0) return; boss.dead = true; boss.t = 0; Sound.fx('clang'); flash('#fff6ea'); points(10000, boss.x, boss.y + 4.4, L.boss.office ? 'DISK FULL' : 'CONTEXT WINDOW EXCEEDED'); burst(boss.x, boss.y + 2, PARTY, 50, 13, .24); siem('ir.neo', L.boss.office ? 'AutoSave contained. Hit END TASK.' : 'the AI is contained. now revoke that key', 'good');
  if (L.boss.office) {
    L.buttonLabel.visible = true;
    L.lockLabel.visible = L.lockWall.visible = false;
    float('END TASK UNLOCKED', L.boss.button, 6, '#7dffcf', 2);
  }
  const c = boss.cage = new THREE.Group(); for (const z of [-1.1, 1.1]) add(Art.mesh('cage', 2, .22), 0, 0, z, c); add(c, boss.x, boss.y);
}
function stepBoss(dt) {
  const b = boss, A = L.boss; b.t += dt; b.inv = Math.max(0, b.inv - dt);
  if (!b.awake) { if (neo.x > A.wake) { b.awake = true; b.t = 0; Sound.fx('roar'); S.shake = calm ? 0 : .5; float(A.office ? 'AUTOSAVE ENABLED' : 'THE MODEL THAT\nSTARTED ALL THIS', b.x - 1, 5.6, '#ff8ac8', 2.6, 40); siem(A.office ? 'office' : 'ai.agent', A.office ? 'replacing all documents with templates' : 'I have been expecting you. statistically', 'bad'); } }
  if (b.dead) { b.y += (2 - b.y) * .2; b.cage.position.set(b.x, b.y, 0); b.g.position.set(b.x, b.y, 0); b.m.rotation.y *= .9; }
  else if (b.awake) {
    const dx = neo.x - b.x, rage = b.hp <= 4 ? 1.35 : 1; b.jump -= dt * rage; b.cd -= dt * rage; b.say -= dt;
    if (b.y <= 2) { b.vx = Math.sin(b.t * .9) * 1.6; if (b.jump < 0) { b.jump = 2.6; b.vy = 17; b.vx = clamp(dx * .6, -4, 4); } }
    b.vy -= 30 * dt; b.x = clamp(b.x + b.vx * dt, A.from + 2.2, A.to - 1.2); b.y += b.vy * dt; if (b.y < 2) { if (b.vy < -8) { S.shake = calm ? 0 : .25; Sound.fx('bump'); } b.y = 2; b.vy = 0; }
    if (b.cd < 0 && Math.abs(dx) < 17) {
      const side = Math.sign(dx) || -1;
      b.cd = A.office ? 2.4 : 1.7;
      if (A.office) {
        // A low disk followed by a high one. Jump the first, stay low for the second.
        for (const [height, speed] of [[.5, 7], [3, 4]]) {
          const m = add(Art.mesh('disk', 3, .1), b.x, b.y + height);
          shots.push({ m, x: b.x + side, y: b.y + height, vx: side * speed, vy: 0, g: 0, w: .7, h: .65, t: 4, disk: true, why: 'overwritten by AutoSave' });
        }
      } else {
        const m = Art.mesh('mail', 3, .1); add(m, 0, 0);
        shots.push({ m, x: b.x + side * 1.2, y: b.y + pick([.45, 2]), vx: side * 7, vy: 0, g: 0, w: .6, h: .5, t: 3, why: 'followed a prompt injection' });
      }
      Sound.fx('mail');
    }
    if (b.say < 0) { b.say = 4.2; const s = label(pick(A.taunts || BOSS), { bg: '#ffd23f', size: 26, tail: 1, wrap: 22 }); add(s, b.x, b.y + 4, 2); floats.push({ s, t: 2.6, life: 2.6, still: 1, follow: b }); }
    b.g.position.set(b.x, b.y, 0); b.m.rotation.y += (clamp(dx * .1, -.6, .6) - b.m.rotation.y) * .1; b.m.rotation.z = Math.sin(b.t * 5) * .03; b.g.visible = !(b.inv > .2 && (b.inv * 16 | 0) % 2);
    if (hit(neo, b, .15)) { if (neo.vy < 0 && neo.y > b.y + b.h * .6) { if (b.inv <= 0) hitBoss(2, neo.x); neo.vy = 17; neo.vx = (Math.sign(neo.x - b.x) || -1) * 7; neo.y = Math.max(neo.y, b.y + b.h); neo.combo = 0; } else if (b.inv <= 0) hurt(A.office ? 'saved as Untitled' : 'was replaced by AI'); }
  }
  if (A.office && !b.dead) {
    const edge = A.button - 1 - neo.w / 2;
    if (neo.x > edge) { neo.x = edge; neo.vx = Math.min(0, neo.vx); }
  } else if (neo.x > A.button - .5 && neo.y < 4 && S.mode === 'play') revoke();
}
function revoke() {
  S.mode = 'win'; S.t = 0; S.phase = 0; S.bossCaged = boss.dead; neo.vx = 0; neo.x = Math.min(neo.x, L.boss.button - .5); L.button.scale.y = .3; Sound.music(null); Sound.fx('revoke'); flash('#e8323c'); S.shake = calm ? 0 : .6; points(5000, neo.x, neo.y + 2.4, L.boss.office ? 'TASK ENDED' : 'API KEY REVOKED');
  if (L.boss.office) siem('office', 'AutoSave terminated. Originals restored.', 'good');
  else siem('iam.keys', 'key revoked. 1 of 1', 'good');
  for (const x of shots) worldG.remove(x.m); shots = []; neo.inv = neo.pto = neo.wired = neo.query = 0; if (!boss.dead) say(L.boss.office ? 'You have unsaved changes!' : 'but I was ALIGNED', boss.x, boss.y + 4, 2);
}
function stepFoe(e, dt) {
  e.t += dt;
  if (e.dead) {
    const p = e.t; if (e.cages) { e.cages.scale.setScalar(p < .1 ? 1.5 - p * 5 : 1); if (p > .55) { const k = (p - .55) * 2.2; e.y += dt * (4 + k * 16); e.x += dt * k * 5; e.cages.scale.setScalar(Math.max(.01, 1 - k)); e.g.scale.setScalar(Math.max(.01, 1 - k)); } e.cages.position.set(e.x, e.y - .1, 0); }
    e.g.position.set(e.x, e.y, 0); if (p > 1.05) { worldG.remove(e.g, e.cages, e.bubble); e.gone = true; } return;
  }
  const dx = neo.x - e.x, far = Math.abs(dx);
  if (!e.on) { if (far < Math.min(halfW + 3, 20)) { e.on = true; e.t = 0; e.dir = Math.sign(dx) || -1; } else return; }
  if (far > 34 && e.type !== 'phish') return;
  const swing = Math.sin(e.t * 11), g = e.g; let turn = clamp(e.vx * .16, -.6, .6), grounded = true, fly = false, careful = false, sp = 0;
  switch (e.type) {
    case 'reply':
      careful = true;
      sp = 1.7;
      if (e.extra) {
        // Fan out before turning back so running through the thread is risky.
        sp = e.t < .55 ? 10 : 4.4;
        if (e.t >= .55 && !e.returned) { e.dir = Math.sign(dx) || -e.dir; e.returned = true; }
      }
      break;
    case 'exception': sp = 1.9; break;
    case 'optimist': sp = 3.3; e.think = (e.think ?? 1) - dt; if (e.think < 0) { e.think = 1.1; if (far < 9 && Math.abs(neo.y - e.y) < 5) e.dir = Math.sign(dx) || 1; } break;
    case 'ransom': sp = 1.7; careful = true; e.body.rotation.z = Math.sin(e.t * 4) * .07; break;
    case 'cve': if (e.state === 'walk') { sp = 2; careful = true; } else { sp = e.state === 'slide' ? 11.5 : 0; if (e.state === 'shell' && e.t > 6) { e.state = 'walk'; e.h = .8; float('PATCH ROLLED BACK', e.x, e.y + 1.2, '#ff8a8a'); } } break;
    case 'exec': case 'eggdrop': case 'cab': case 'kerb': case 'xdcc': {   // everything that hops: jump speed, ground speed, rest between hops
      const [jv, hs, rest] = { exec: [14, 4.2, 1.25], eggdrop: [11.5, 2.7, .28], cab: [10, 1.1, .8], kerb: [12.5, 4.8, .75], xdcc: [7, 0, 1.6] }[e.type]; e.think = (e.think ?? rest * .6) - dt;
      if (e.landed && e.think < 0) { e.vy = jv * (e.type === 'eggdrop' ? .75 + Math.random() * .5 : 1); if (e.type !== 'eggdrop' || Math.random() < .4) e.dir = Math.sign(dx) || 1; e.think = rest; e.landed = false; }
      sp = e.landed ? 0 : hs; const q = e.landed ? 1 - Math.max(0, .15 - e.think) : 1.08; g.scale.set(2 - q, q, 1);
      if (e.type === 'kerb' && Math.abs(dx) > .3) e.body.rotation.y += ((dx > 0 ? Math.PI : 0) - e.body.rotation.y) * .2;
      if (e.type === 'xdcc') { e.cd = (e.cd ?? .9) - dt; if (e.cd < 0 && far < 11) { e.cd = 2.1; const m = Art.mesh('backup', 3, .045); add(m, 0, 0); shots.push({ m, x: e.x, y: e.y + 1.1, vx: clamp(dx * .8, -6.5, 6.5), vy: 10, g: 20, w: .4, h: .4, t: 3, why: 'ran totally_not_a_trojan.exe' }); Sound.fx('mail'); } }
      break;
    }
    case 'meeting': fly = true; e.x -= 2.3 * dt; e.y = e.y0 + Math.sin(e.t * 2.2) * 1.5; e.parts.forEach(w => { w.rotation.z = Math.sin(e.t * 16) * .6; }); turn = -.3; break;
    case 'agent': {
      fly = true; e.halo.rotation.set(1.45 + Math.sin(e.t * 3) * .2, Math.cos(e.t * 3) * .2, 0);
      if (e.t > 11) { e.vy -= 30 * dt; e.y += e.vy * dt; if (!e.oom) { e.oom = true; float('CONTEXT WINDOW EXCEEDED', e.x, e.y + 1.3, '#ff8ac8', 1.8, 28); siem('ai.gateway', 'agent forgot what it was doing', 'good'); e.src.done = true; } g.rotation.z += dt * 5; break; }
      const ty = neo.y + .5 + Math.sin(e.t * 3) * .9, d = Math.hypot(dx, ty - e.y) || 1, a = 9; e.vx += dx / d * a * dt; e.vy += (ty - e.y) / d * a * dt; const v = Math.hypot(e.vx, e.vy), m = 4.7; if (v > m) { e.vx *= m / v; e.vy *= m / v; } e.x += e.vx * dt; e.y = Math.max(2.1, e.y + e.vy * dt); turn = clamp(e.vx * .15, -.7, .7); break;
    }
    case 'bill': fly = true; e.x -= 7.5 * dt; e.body.rotation.z = Math.sin(e.t * 20) * .03; turn = 0; if (e.x < neo.x - 20) { worldG.remove(g, e.bubble); e.gone = true; return; } break;
    case 'shadow': { fly = true; const seen = Math.sign(-dx) === neo.dir; e.body.visible = !seen; e.shy.visible = seen; if (!seen && far < 13) { const ty = neo.y + .1 - e.y, d = Math.hypot(dx, ty) || 1; e.x += dx / d * 3.1 * dt; e.y += ty / d * 3.1 * dt; } turn = seen ? 0 : Math.sign(dx) * .4; g.scale.setScalar(seen ? .96 : 1 + Math.sin(e.t * 8) * .04); break; }
    case 'auditor': {
      e.think = (e.think ?? .8) - dt; e.hop = (e.hop ?? 2.5) - dt; e.dir = Math.sin(e.t * 1.6) > 0 ? 1 : -1; sp = 1; careful = true; if (e.landed && e.hop < 0) { e.vy = 12; e.hop = 2.6; }
      if (e.think < 0 && far < 11) { e.think = 1.7; const m = Art.mesh('sheet', 2, .08); add(m, 0, 0); shots.push({ m, x: e.x, y: e.y + 1.1, vx: clamp(dx * .85, -7, 7), vy: 9.5, g: 20, w: .4, h: .4, t: 3, why: 'buried in audit evidence requests' }); Sound.fx('mail'); } break;
    }
    case 'phish': { fly = true; turn = 0; const p = e.pipe, c = e.t % 4.6; let up = c < .5 ? c / .5 : c < 2.1 ? 1 : c < 2.6 ? 1 - (c - 2.1) / .5 : 0; if (up === 0 && far < 1.7 && c > 4) e.t -= dt; e.y = 2 + p.h - 1.65 + up * 1.65; e.g.visible = up > .02; e.body.rotation.z = Math.sin(e.t * 9) * .06; break; }
  }
  if (!fly) {
    e.vx = sp * e.dir; e.vy = Math.max(-21, e.vy - GRAV * dt);
    if (careful && e.landed && !at(e.x + e.dir * .5, e.y - .2)) { e.dir *= -1; e.vx = -e.vx; }
    const r = move(e, dt); e.landed = r.floor; grounded = r.floor;
    if (r.wall) { e.dir = -r.wall; if (e.state === 'slide') Sound.fx('bump'); }
    e.parts.forEach((p, i) => { p.position.y = sp ? Math.max(0, (i ? -swing : swing) * .12) : 0; });
    if (e.type !== 'ransom') e.body.rotation.z = grounded && sp ? swing * .06 : 0;
    if (e.type === 'cve') { const sh = e.state !== 'walk'; e.headM.visible = !sh; e.parts.forEach(p => { p.visible = !sh; }); e.body.position.y = sh ? 0 : .12; e.headM.position.x = e.dir * .58; turn = 0; if (e.state === 'slide') e.body.rotation.y += dt * 22; }
  }
  g.position.set(e.x, e.y, e.type === 'phish' ? 0 : .02); if (e.type !== 'agent' || !e.oom) g.rotation.y += (turn - g.rotation.y) * .15;
  if (e.y < -3) { worldG.remove(g, e.bubble); e.gone = true; if (!e.oom) { e.src.done = true; siem('hr.system', `${FOES[e.type].name} walked into the backlog unaided`); } return; }
  if (e.state === 'slide') for (const o of foes) if (o !== e && o.on && !o.dead && o.g.visible && hit(e, o)) { capture(o, 'EXPLOIT CHAIN'); }
  // contact with neo
  if (S.mode !== 'play' || !g.visible || e.oom || !hit(neo, e, .08)) return;
  if (neo.pto > 0) { capture(e, 'OUT OF OFFICE'); return; }
  const above = neo.vy < 0 && neo.y > e.y + e.h * .4;
  if (e.type === 'reply' && !e.extra && !above) { replyAll(e); return; }
  if (e.type === 'reply' && e.extra && e.t < .55 && !above) return;
  if (e.type === 'cve' && e.state === 'shell') { if (e.t < .25) return; e.state = 'slide'; e.dir = Math.sign(e.x - neo.x) || neo.dir; e.x = neo.x + e.dir * 1; neo.inv = Math.max(neo.inv, .25); Sound.fx('kick'); points(100, e.x, e.y + 1, 'WEAPONISED'); return; }
  if (above && !e.spiky) {
    neo.vy = keys.j ? 17 : 10; neo.y = Math.max(neo.y, e.y + e.h);
    if (e.hp > 1) { e.hp--; e.vy = 0; float('DEFERRED TO\nNEXT WEEK', e.x, e.y + 1.8, '#ffd23f', 1.2, 26); Sound.fx('kick'); }
    else if (e.type === 'cve') { e.state = 'shell'; e.t = 0; e.h = .65; points(100, e.x, e.y + 1, 'MITIGATED'); Sound.fx('kick'); } else capture(e, e.type === 'kerb' ? 'ROASTED' : undefined);
  } else hurt(`stopped by ${FOES[e.type].name}: "${e.said || FOES[e.type].say[0]}"`);
}
function stepThings(dt) {
  for (const k of L.tickets) if (!k.got && Math.abs(k.x - neo.x) < .85 && k.y + .6 > neo.y && k.y < neo.y + neo.h) {
    k.got = true; worldG.remove(k.m); const n = L.tickets.filter(q => q.got).length; Sound.fx('ticket'); S.score += 1500; burst(k.x, k.y, [0xffd23f, 0xffffff], 18, 8, .16); float(`SERVICE TICKET ${n}/3`, neo.x, neo.y + 2.2, '#ffd23f', 1.6, 32); siem('kerb.tgs', `4769 ticket granted (${n}/3). etype: RC4, bless them`, 'good');
    if (n === 3 && L.gate) { const G = L.gate; G.open = true; G.m.visible = G.tag.visible = false; for (let y = 2; y < L.H + 3; y++) L.solid[G.x][y] = null; Sound.fx('roast'); flash('#ff8a1f'); S.shake = calm ? 0 : .4; burst(neo.x, neo.y + 1, [0xff5a1c, 0xffd23f, 0xff8b2b], 50, 13, .26); float('KERBEROASTED\nsvc_backup : Summer2024!', neo.x, neo.y + 3.4, '#ff8a3c', 3, 42); siem('hashcat', 'cracked in 4 seconds. DC01 is open', 'good'); }
  }
  for (const l of L.logs) if (!l.got) {
    if (neo.query > 0) { const dx = neo.x - l.x, dy = neo.y + .6 - l.y, d = Math.hypot(dx, dy); if (d < 6) { const k = (7 - d) * 3.4 * dt / d; l.x += dx * k; l.y += dy * k; } }
    if (Math.abs(l.x - neo.x) < .75 && l.y + .6 > neo.y && l.y < neo.y + neo.h) { l.got = true; worldG.remove(l.m); getLog(l.x, l.y + .3); }
  }
  for (const i of items) {
    i.t += dt;
    if (i.y < i.rise) { i.y += dt * 1.8; if (i.y >= i.rise) { i.rise = -99; i.y += .01; i.vx = ['edr', 'query', 'energy'].includes(i.type) ? 0 : 2.6; } }
    else { i.vy -= GRAV * dt; const r = move(i, dt); if (r.wall) i.vx = -r.wall * 2.6; if (r.floor && i.type === 'pto') i.vy = 13; if (hit(neo, i)) takeItem(i); }
    i.m.position.set(i.x, i.y, 0); i.m.rotation.y = Math.sin(i.t * 3) * .5; if (i.y < -3) { i.dead = true; worldG.remove(i.m); }
  }
  items = items.filter(i => !i.dead);
  for (const s of shots) {
    s.t -= dt;
    if (s.disk) s.m.rotation.z += dt * 5;
    if (s.mine) { s.vy -= 34 * dt; const r = move(s, dt); if (r.floor) s.vy = 8; if (r.wall) s.t = 0; for (const e of foes) if (e.on && !e.dead && e.g.visible && hit(s, e)) { capture(e, L.trout ? 'SLAPPED WITH A LARGE TROUT' : 'HOST ISOLATED'); s.t = 0; break; } if (boss && boss.awake && !boss.dead && s.t > 0 && hit(s, boss)) { hitBoss(1, s.x); s.t = 0; } }
    else { s.vy -= (s.g ?? 9) * dt; s.x += s.vx * dt; s.y += s.vy * dt; if (at(s.x, s.y)) s.t = 0; if (s.t > 0 && hit(neo, s)) { s.t = 0; hurt(s.why || 'opened the attachment'); } }
    s.m.position.set(s.x, s.y, .1); s.m.rotation.z += dt * 6; if (s.t <= 0) { burst(s.x, s.y, s.mine ? 0x3fdcc9 : 0xfff1dc, 5, 4, .1); worldG.remove(s.m); }
  }
  shots = shots.filter(s => s.t > 0);
}
function targetName() {
  const { name, alias } = L.apt;
  return alias ? name + ' — ' + alias : name;
}
function stepApt(dt) {
  if (apt.state !== 'free') return; apt.t += dt; apt.y = 6.6 + Math.sin(apt.t * (.9 + L.i * .3)) * 3.2; apt.g.position.y = apt.y; apt.m.rotation.y = -.35 + Math.sin(apt.t * 2) * .2;
  const d = L.POLE - neo.x; apt.b.visible = d < 16 && d > -5; if (d > 18 || d < 2.5) return;
  if (!apt.said) { apt.said = 1; siem('threat.intel', `${targetName()} on the uplink. jump on it from as high as you can`, 'bad'); }
  apt.cd -= dt; if (apt.cd < 0) { apt.cd = L.apt.cd || 2.3; const m = Art.mesh('mail', 2, .08); add(m, 0, 0); shots.push({ m, x: L.POLE, y: apt.y + 1, vx: -5.2, vy: 3, w: .4, h: .35, t: 4 }); Sound.fx('mail'); }
}

// ---------------------------------------------------------------- the capture
function grab() {
  S.mode = 'win'; S.t = 0; S.phase = 0; const h = clamp((neo.y - 2) / 9, 0, 1); S.height = h; S.tackle = Math.abs(neo.y - apt.y) < 2;
  const p = Math.max(500, Math.round(h * 10) * 500) + (S.tackle ? 3000 : 0); points(p, L.POLE - 1, neo.y + 2.4, S.tackle ? 'DIRECT TACKLE!' : 'GOT THE CABLE!');
  neo.vx = neo.vy = 0; neo.x = L.POLE - .1; apt.state = 'caught'; apt.b.visible = false; S.slide = neo.y; S.aptFrom = apt.y; Sound.music(null); Sound.fx('slide');
  for (const s of shots) worldG.remove(s.m); shots = []; flash('#ffd23f'); siem('ir.neo', 'hands on ' + targetName(), 'good'); neo.inv = neo.pto = neo.wired = neo.query = 0;
}
const say = (t, x, y, life = 2.4) => { const s = label(t, { bg: '#fff6ea', size: 27, tail: 1, wrap: 24 }); add(s, x, y, 2); floats.push({ s, t: life, life, still: 1 }); };
function stepWin(dt) {
  const t = S.t, final = !!L.boss, P = final ? L.boss.button - 1.6 : L.POLE; const once = (k, at, f) => { if (S.phase === k && t >= at) { S.phase++; f(); } };
  if (final) {   // the bridge goes tile by tile, right to left, and takes the model with it
    L.bridge.forEach(b => { if (t > .5 + (L.boss.to - b.x) * .07) { b.vy -= 30 * dt; b.m.position.y += b.vy * dt; b.m.rotation.z += dt * 2; } });
    if (t > 1.3) { boss.vy -= 24 * dt; boss.y += boss.vy * dt; boss.g.position.y = boss.y; boss.m.rotation.z += dt * .8; if (boss.cage) boss.cage.position.y = boss.y; }
    if (!neo.ground && neo.y > 2 && t < 1) neo.y = Math.max(2, neo.y - 9 * dt); if (t > 1) neo.y = neo.lying ? neo.y : 2;
    once(0, 1.3, () => { boss.vy = 5; Sound.fx('slide'); });
    once(1, 2.1, () => { Sound.fx('smash'); S.shake = calm ? 0 : .4; burst(boss.x, 1.5, [0xff5a1c, 0xffd23f, 0xff8b2b], 60, 15, .3); float(L.boss.office ? 'AUTOSAVE DISABLED' : S.bossCaged ? 'AI CAPTURED\nAND SHREDDED' : 'ACCESS REVOKED', L.boss.to, 8, '#ffd23f', 3.4, 54); siem(L.boss.office ? 'office' : 'ai.agent', 'connection closed by remote host', 'good'); });
    once(2, 2.4, () => Sound.fx('win')); once(3, 3.2, () => {});
    if (S.phase >= 4 && neo.x > L.boss.button - .35 && neo.x < L.boss.button + 1.35) neo.y = Math.max(neo.y, 2.95);
  }
  else if (t < 1.1) { const k = t / 1.1; neo.y = S.slide + (3 - S.slide) * k; apt.y = S.aptFrom + (3.4 - S.aptFrom) * k; apt.g.position.y = apt.y; apt.m.rotation.y += dt * 14; }
  if (!final) once(0, 1.1, () => { neo.x = P - 1.6; neo.y = 2; apt.m.rotation.y = -.3; apt.g.position.set(P + 2.6, 2, .2); const c = new THREE.Group(); for (const z of [-.75, .75]) add(Art.mesh('cage', 2, .15), 0, 0, z, c); apt.cage = add(c, P + 2.6, 13, .2); });
  if (!final) { if (apt.cage && t < 1.6) apt.cage.position.y = 2 + 11 * Math.max(0, 1 - ((t - 1.1) / .45) ** 2);
  once(1, 1.56, () => { apt.cage.position.y = 2; Sound.fx('clang'); flash('#fff6ea'); S.shake = calm ? 0 : .5; burst(P + 2.6, 3, PARTY, 50, 13, .22);
    const banner = L.apt.name + ' CAPTURED' + (L.apt.alias ? '\n' + L.apt.alias : '');
    float(banner, P + 1, 7.4, '#ffd23f', 3.4, L.apt.alias ? 42 : 54); siem('ir.neo', `${targetName()} contained. dwell time: ${61 + L.i} days`, 'good'); });
  once(2, 1.95, () => Sound.fx('win'));
  once(3, 2.5, () => say(L.apt.excuse, P + 2.6, 4.9)); }
  if (t > 3.4 && neo.x < L.BED - .9 && S.phase >= 4) { neo.vx = 3.6; neo.x += neo.vx * dt; neo.dir = 1; if (S.phase === 4 && neo.x > P + 5.4) { S.phase = 5; say(L.boss?.office ? 'save yourself' : final ? 'no more agents' : L.apt.reply, neo.x + 1, 4.1, 1.8); } S.bedT = t; } else if (S.phase >= 4) neo.vx = 0;
  if (S.phase === 5 && neo.x >= L.BED - .9 && t > S.bedT + .3) { S.phase = 6; neo.lying = true; neo.x = L.BED + 1; neo.y = 3.05; L.blanket.visible = true; Sound.fx('lullaby'); document.body.classList.add('sleep'); }
  if (S.phase >= 6) { if (t > S.bedT + 1.4 && (t * 1 | 0) !== S.zz && S.phase === 6) { S.zz = t | 0; float('Z', L.BED + 2.2 + Math.random(), 4, '#fff6ea', 1.6, 34); Sound.fx('snore'); } }
  if (S.phase === 6 && t > S.bedT + 4.6) { S.phase = 7; if (!LEVELS[L.i + 1]) { S.time = Math.max(S.time, 0); float('DO NOT DISTURB: ON', L.BED + 1, 5.6, '#7dffcf', 3, 40); Sound.fx('snapshot'); siem('pager', 'delivery failed. battery removed', 'good'); return; } Sound.fx('page'); document.body.classList.remove('sleep'); flash('#e8323c'); say('P1: NEW INCIDENT ' + LEVELS[L.i + 1].id, L.BED + .4, 6.3, 9); neo.awoken = true; siem('pager', 'P1 opened. assigned to: neo', 'bad'); }
  if (S.phase === 7 && t > S.bedT + 7) { S.phase = 8; report(); }
}
function report() {
  document.body.classList.remove('sleep');
  const pct = Math.round(S.logs / L.totalLogs * 100), conf = pct < 35 ? 'LOW' : pct < 70 ? 'MODERATE' : 'HIGH', bonus = Math.ceil(S.time) * 20; S.score += bonus; S.mode = 'done'; hud();
  const isBest = S.score > best; if (isBest) { best = S.score; try { localStorage.setItem('superhell.best', best); } catch {} }
  $('caseId').textContent = 'P1 / ' + L.id + ' / ' + L.name;
  $('r-conf').textContent = `We assess with ${conf} confidence that it was ${targetName()}.`;
  $('r-note').textContent = pct < 35 ? 'You caught them, but the evidence would fit on a napkin. Legal has questions.' : pct < 70 ? 'Decent timeline. Three gaps, all of them named "logging was disabled".' : 'Complete timeline. Nobody will read it, but it is beautiful.';
  const contained = Math.round(100 * S.caught / Math.max(1, L.totalFoes));
  $('r-list').innerHTML = [['Logs collected', `${S.logs} of ${L.totalLogs}`], ['Bad ideas contained', `${S.caught} of ${L.totalFoes} (${contained}%)`], ['Detections fired', S.detections], ['Longest correlation', S.bestStreak + ' logs'], ['Capture', L.boss?.office ? (S.bossCaged ? 'Caged, then closed' : 'Task ended') : L.boss ? (S.bossCaged ? 'Caged, then revoked' : 'Key revoked') : S.tackle ? 'Direct tackle' : Math.round(S.height * 100) + '% up the mast'], ['SLA bonus', '+' + bonus], ...(L.theme === 'inbox' ? [['Copies sent', S.replies]] : []), ...(L.theme === 'mirc' ? [['Wrong leads', S.wrongLeads]] : []), ['Times owned', S.deaths]].map(r => `<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join('');
  $('r-next').textContent = personalize(L.next); const nx = LEVELS[L.i + 1]; $('nextBtn').hidden = !nx; if (nx) $('nextBtn').textContent = `Next: ${nx.id} ${nx.name}`; $('r-score').textContent = S.score.toLocaleString('en'); $('r-best').textContent = isBest ? 'New personal best' : 'Best ' + best.toLocaleString('en'); show('report'); (nx ? $('nextBtn') : $('againBtn')).focus({ preventScroll: true });
}

// ---------------------------------------------------------------- frame
function step(dt = DT) {
  S.t += dt; S.streakT -= dt;
  if (S.mode === 'play') {
    S.time -= dt; if (S.time < (L.limit ? 15 : 100) && !S.warned) { S.warned = true; Sound.fx('warn'); float(L.limit ? 'REBOOT IN 15 SECONDS' : 'SLA BREACH IMMINENT', neo.x, neo.y + 3, '#ff8a8a', 2, 36); } if (S.time <= 0) die(L.limit ? 'Windows restarted without saving your work' : 'SLA breached. a VP is typing...');
    if (S.mode === 'play') stepLifts(dt); if (S.mode === 'play') stepNeo(dt); if (boss && S.mode === 'play') stepBoss(dt); if (S.mode === 'play') { stepThings(dt); stepApt(dt); }
    for (const e of foes) if (S.mode === 'play' || e.dead) stepFoe(e, dt); foes = foes.filter(e => !e.gone); tuneMusic();
  } else if (S.mode === 'dying') { const k = dt * .38; neo.vy -= 38 * k; neo.y += neo.vy * k; if (S.t > 3.3 || S.t > .8 && press.j) { document.body.classList.remove('owned'); if (S.lives > 0) respawn(); else { S.mode = 'done'; Sound.fx('over'); $('o-score').textContent = S.score.toLocaleString('en'); $('snapBtn').textContent = S.check ? 'Restore from snapshot' : 'Restore from tape'; $('overAgain').hidden = !S.check; show('over'); } } }
  else if (S.mode === 'pipe') { neo.vx = 0; neo.y -= dt * 2.4; if (S.t > .8) exitPipe(S.pipe); }
  else if (S.mode === 'win') { stepWin(dt); for (const e of foes) if (e.dead) stepFoe(e, dt); }
  press.j = press.x = 0;
}
// Physics ticks at 60 Hz; the screen may not. Draw everything that moves part-way between its last two ticks.
const seen = { x: 0, y: 0 }, movers = () => [neo, ...foes, ...items, ...shots, ...L.lifts, ...(boss ? [boss] : [])];
function remember() { for (const o of movers()) { o.px = o.x; o.py = o.y; } }
function blend(a) {
  const at = (o, k, p) => o[p] === undefined || Math.abs(o[k] - o[p]) > 1.5 ? o[k] : o[p] + (o[k] - o[p]) * a;   // no smear across a teleport
  seen.x = at(neo, 'x', 'px'); seen.y = at(neo, 'y', 'py'); if (a === 1) return;
  for (const e of foes) if (!e.dead && e.on) { e.g.position.x = at(e, 'x', 'px'); e.g.position.y = at(e, 'y', 'py'); }
  for (const o of [...items, ...shots, ...L.lifts]) { o.m.position.x = at(o, 'x', 'px'); o.m.position.y = at(o, 'y', 'py'); }
  if (boss && !boss.dead) { boss.g.position.x = at(boss, 'x', 'px'); boss.g.position.y = at(boss, 'y', 'py'); }
}
function drawNeo(dt) {
  const n = neo, v = n.v, target = (n.big ? 1 : .64), sleepy = n.idle > 5, dead = S.mode === 'dying', sp = Math.abs(n.vx), win = S.mode === 'win' || S.mode === 'done' && S.phase;
  n.size += (target - n.size) * Math.min(1, dt * 12); v.g.scale.setScalar((n.lying ? 1 : 1.14) * n.size * (n.size !== target && Math.abs(target - n.size) > .03 ? 1 + Math.sin(performance.now() * .05) * .1 : 1)); v.g.position.set(seen.x, seen.y, S.mode === 'pipe' ? 0 : dead ? 2 : .02);
  setFace(v, n.lying && !n.awoken || sleepy ? 'Sleep' : n.pto > 0 ? 'Shades' : n.lying || n.wired > 0 ? 'Wired' : n.big || win && S.phase > 1 ? 'Awake' : 'Head'); v.headset.visible = n.edr;
  v.turn += ((n.dir > 0 ? .3 : Math.PI - .3) - v.turn) * Math.min(1, dt * 16); v.g.rotation.y = -v.turn + .0;
  n.walk += sp * dt * 2.3 / Math.max(.6, n.size); const s = Math.sin(n.walk), amp = clamp(sp / 6, 0, 1), air = !n.ground && S.mode === 'play', tired = n.big ? 0 : 1, br = Math.sin(performance.now() * .002);
  v.legs[0].rotation.z = air ? .7 : s * .8 * amp; v.legs[1].rotation.z = air ? -.5 : -s * .8 * amp;
  v.arms[1].rotation.z = air ? 2.4 : s * .8 * amp + .1;
  v.arms[0].rotation.z = n.throwT > 0 ? 1.6 : air ? .9 : .2 - s * .25 * amp;
  v.body.position.y = Math.abs(s) * .07 * amp; v.body.rotation.z = air ? 0 : -.05 - tired * .07 - amp * .06; v.head.rotation.z = sleepy ? -.5 + br * .06 : -tired * .13 + br * .03;
  // Caffeine jitters: lift the mug, shiver twice, then relax. Keep the feet planted.
  let wrist = 0;
  if (!calm && n.wired > 0 && S.mode === 'play' && n.ground && !n.throwT) {
    const phase = Math.min(1, (frameT % 1.35) / .6);
    const lift = Math.sin(Math.PI * phase) ** 2 * (1 - .8 * amp) * Math.min(1, n.wired * 3);
    const tremor = lift * Math.sin(phase * Math.PI * 5);
    v.arms[0].rotation.z += .95 * lift + .32 * tremor;
    v.arms[1].rotation.z -= .35 * lift + .18 * tremor;
    v.head.rotation.z += .15 * lift - .09 * tremor;
    wrist = .13 * lift * Math.cos(phase * Math.PI * 5);
  }
  v.mug.rotation.z = -v.arms[0].rotation.z + wrist;
  v.g.rotation.z = dead ? S.t * 5 : n.lying ? -Math.PI / 2 : 0; if (n.lying) { v.g.rotation.set(0, 0, -Math.PI / 2 + Math.PI * .0); v.g.position.set(L.BED + (n.awoken ? .6 : .9), 3.4, .1); v.legs.forEach(l => { l.rotation.z = 0; }); }
  v.g.visible = !(n.inv > 0 && S.mode === 'play' && (n.inv * 14 | 0) % 2);
  v.mat.emissive.setHSL(performance.now() * .0015 % 1, 1, n.pto > 0 && (n.pto > 2 || (n.pto * 8 | 0) % 2) ? .1 : 0);
}
let frameT = 0;
function draw(dt, a = 1) {
  frameT += dt; const t = frameT; blend(a); drawNeo(dt);
  for (const l of L.logs) if (!l.got) { l.m.position.set(l.x, l.y + Math.sin(t * 3 + l.x0) * .08, 0); l.m.rotation.y = Math.sin(t * 2.2 + l.x0 * .5) * .7; }
  for (const k of L.tickets) if (!k.got) { k.m.rotation.y = t * 2; k.m.position.y = k.y + Math.sin(t * 3) * .12; }
  for (const b of L.blocks) if (b.bump > 0) { b.bump = Math.max(0, b.bump - dt * 6); b.m.position.y = b.y + .5 + Math.sin(b.bump * Math.PI) * .4; }
  mats.alert.emissive.setScalar(0).setHex(0xff8a1f).multiplyScalar(.14 + .12 * Math.sin(t * 5));
  T.lava.offset.set(t * .05, Math.sin(t) * .03); lavaSea.material.map.offset.set(t * .02, t * .015);
  if (L.boss) {
    const locked = L.boss.office && !boss.dead;
    L.button.material.color.setHex(locked ? 0x70677d : Math.sin(t * 6) > 0 && S.mode === 'play' ? 0xff6a5c : 0xe8323c);
  } else if (apt.state === 'free') L.packets.forEach((p, i) => { p.position.y = 3 + (t * 2.4 + i * 1.8) % 10.6; }); else L.packets.forEach(p => { p.visible = false; });
  for (const b of bits) { b.t -= dt; if (!b.keep) b.vy -= 22 * dt; else b.vy -= 26 * dt; b.m.position.x += b.vx * dt; b.m.position.y += b.vy * dt; b.m.position.z += b.vz * dt; b.m.rotation.x += dt * 8; if (b.keep) b.m.rotation.set(0, b.t * 14, 0); if (b.t <= 0) worldG.remove(b.m); } bits = bits.filter(b => b.t > 0);
  for (const f of floats) { f.t -= dt; if (f.follow) f.s.position.set(f.follow.x, f.follow.y + 4, 2); else if (!f.still) f.s.position.y += dt * 1.1; f.s.material.opacity = clamp(f.t * 3, 0, 1); const k = (f.still ? .8 : .85) * Math.min(1, (f.life - f.t) * 9 + .3); f.s.scale.set(f.s.userData.w * textScale * k, f.s.userData.h * textScale * k, 1); if (f.t <= 0) { worldG.remove(f.s); f.s.material.dispose(); } } floats = floats.filter(f => f.t > 0);
  // Speech: nearest first, pushed up where two would overlap.
  const placed = []; for (const e of foes.filter(e => e.on && !e.dead).sort((a, b) => Math.abs(a.x - neo.x) - Math.abs(b.x - neo.x))) {
    const show = e.g.visible && !e.oom && Math.abs(e.x - neo.x) < Math.min(halfW + 1, 12) && !(e.type === 'cve' && e.state !== 'walk') && ($('title').hidden ? placed.length < 3 : titleQuote(e, t)) && S.mode !== 'win'; e.bubble.visible = show; if (!show) continue;
    e.said ??= (() => { const s = pick(FOES[e.type].say), r = textTex(s, { bg: FOES[e.type].threat >= 5 ? '#ffd23f' : '#fff6ea', size: 25, tail: 1 }); e.bubble.material.map = r.t; e.bubble.userData = r; return s; })();
    const scale = textScale * .8;
    const w = e.bubble.userData.w * scale, h = e.bubble.userData.h * scale; let y = e.y + e.h + .25; for (const p of placed) if (Math.abs(p.x - e.x) < (p.w + w) / 2 && y < p.y + p.h && y + h > p.y) y = p.y + p.h + .08;
    e.bubble.scale.set(w, h, 1); e.by = e.by === undefined ? y : e.by + (y - e.by) * Math.min(1, dt * 12); e.bubble.position.set(e.x, e.by, 1.5); placed.push({ x: e.x, y, w, h });
  }
  // Camera.
  const zn = L.zones.find(q => neo.x >= q.a - .5 && neo.x <= q.b + 1.5) || zone; if (zn !== zone) enterZone(zn); const z = [zn.a, zn.b + 1], lo = z[0] + Math.min(halfW, (z[1] - z[0]) / 2), hi = z[1] - Math.min(halfW, (z[1] - z[0]) / 2);
  const ahead = Math.min(3, halfW * .25); look += ((S.mode === 'win' ? ahead : ahead * (.45 + .55 * clamp(neo.vx / 7, -1, 1))) - look) * Math.min(1, dt * 1.7);
  const want = clamp(S.mode === 'dying' ? neo.x : !$('title').hidden ? 16 : seen.x + look, lo, hi); camX += (want - camX) * Math.min(1, dt * 14); if (Math.abs(want - camX) > 25) camX = want; camX = clamp(camX, lo, hi);
  const owned = S.mode === 'dying', ground = owned ? clamp(neo.y, 1.5, 9) + 1 - camY : Math.max(0, Math.min(neo.y, 12) - 7) * .6;
  lift += (ground * (owned ? 1 - zoom + .35 : 1) - lift) * Math.min(1, dt * 4); zoom += ((owned && !calm ? .62 : 1) - zoom) * Math.min(1, dt * (owned ? 2.2 : 8)); S.shake = Math.max(0, (S.shake || 0) - dt); const sh = S.shake * .5, cx = camX + Math.sin(t * 90) * sh, cy = camY + lift + Math.cos(t * 77) * sh, dist = zoom * span / 2 / Math.tan(camera.fov * Math.PI / 360);
  camera.position.set(cx, cy + 3, dist); camera.lookAt(cx, cy, 0); sun.position.set(camX - 12, 24, 20); sun.target.position.set(camX + 1, 3, 0); lavaSea.position.x = Math.round(camX / 6) * 6;
  embers.position.x = 0; if (!calm) { for (let i = 0; i < EMB; i++) { ember[i * 3 + 1] += dt * (.5 + i % 5 * .22); ember[i * 3] += Math.sin(t + i) * dt * .3; if (ember[i * 3 + 1] > 15) ember[i * 3 + 1] = -3; if (ember[i * 3] < camX - 24) ember[i * 3] += 48; if (ember[i * 3] > camX + 24) ember[i * 3] -= 48; } embers.geometry.attributes.position.needsUpdate = true; }
  hud(); renderer.render(scene, camera);
}
function resize() {
  if (apps[themeName]) $('desktop').style.setProperty('--top', $('hud').offsetHeight + 'px');
  if (themeName === 'mirc') $('client').style.setProperty('--hud', $('hud').offsetHeight + 'px');
  const w = innerWidth, h = innerHeight; renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.setSize(w, h, false); camera.aspect = w / h;
  const title = !$('title').hidden, short = h <= 520 && w > h;
  span = title ? Math.max(12, 10.7 / camera.aspect) : Math.max(14.8, 13.5 / camera.aspect);
  halfW = span * camera.aspect / 2;
  const floor = title ? .255 : short ? .25 : touch && h > w ? clamp(.5 - 286 / h, .04, .22) : .22;
  camY = 2 + span * floor;
  camera.updateProjectionMatrix();
  scene.fog.near = 38 + (span - 16) * 2;
  scene.fog.far = 120 + (span - 16) * 2;
  textScale = clamp(15 / (h / span * .4), $('title').hidden ? 1 : .85, 1.75);
}

// ---------------------------------------------------------------- shell
let running = false, last = 0, acc = 0;
function show(id) { for (const p of ['title', 'pause', 'report', 'over']) $(p).hidden = p !== id; document.body.classList.toggle('playing', !id); if (id) $(id).querySelector('button')?.focus({ preventScroll: true }); }
// Title tableau: neo asleep on his feet, the quotes closing in.
function titleQuote(e, t) {
  if (innerHeight <= 520 || innerWidth < 360) return false;
  const alternate = !calm && halfW > 10.5 && Math.floor(t / 5) % 2;
  return alternate ? e.type === 'exception' || e.type === 'exec' : e.type === 'optimist' || e.type === 'agent';
}
function poseTitle() {
  for (const b of L.blocks) b.m.visible = false; for (const m of L.boards) m.visible = false; for (const e of foes) worldG.remove(e.g, e.bubble);
  neo.x = 16; neo.dir = 1; neo.big = true; neo.idle = 9; camX = 16;
  foes = [['optimist', -2.5, 2, 0], ['agent', 3.7, 2.5, 2], ['exception', -5.6, 2, 0], ['exec', 7.3, 2, 0], ['cve', -8.8, 2, 3]].map(([type, dx, y, i]) => { const e = makeFoe({ type, x: 15.5 + dx, y }); e.on = true; e.said = FOES[type].say[i]; const r = textTex(e.said, { bg: FOES[type].threat >= 5 ? '#ffd23f' : '#fff6ea', size: 25, tail: 1 }); e.bubble.material.map = r.t; e.bubble.userData = r; e.g.scale.setScalar(1.25); e.g.rotation.y = -Math.sign(dx) * .4; e.g.traverse(o => { if (o === e.headM) o.position.x *= -1; }); return e; });
}
// `snap` resumes at the level's flag: used after a game over, so a snapshot is worth something.
function start(i = 0, carry = null, snap = false) { Sound.init(); newGame(i, carry); if (snap) { S.check = true; L.flag.material = matOf(0x7dffcf, true); placeNeo(L.CHECK + .5, 2); camX = neo.x + 4; siem('backup.job', 'restored from snapshot', 'good'); } running = true; acc = 0; show(null); resize(); $('h-world').textContent = L.id; $('c-id').textContent = 'World ' + L.id; $('c-name').textContent = L.name; $('c-blurb').textContent = L.blurb; const c = $('card'); c.classList.remove('go'); void c.offsetWidth; c.classList.add('go'); tuneMusic(); Sound.fx('page'); $('view').focus(); }
function toTitle() {
  running = false; dropInput(); Sound.pause(false); Sound.music(null);
  for (const id of ['card', 'toast']) $(id).classList.remove('go');
  newGame(); poseTitle(); show('title'); $('title').scrollTop = 0; $('h-best').textContent = best ? 'Best ' + best.toLocaleString('en') : ''; resize();
}
function pause(v = running) { if (v === !running || S.mode === 'done') return; running = !v; dropInput(); Sound.pause(v); show(v ? 'pause' : null); }
function loop(now) { requestAnimationFrame(loop); const dt = Math.min(.1, (now - last) / 1000); last = now; if (running) { acc += dt; while (acc >= DT) { remember(); step(); acc -= DT; } } if (running || !$('title').hidden) draw(dt, running ? acc / DT : 1); }
const held = new Set();
const KEY = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowDown: 'd', KeyS: 'd', Space: 'j', ArrowUp: 'j', KeyW: 'j', KeyZ: 'j', ShiftLeft: 'run', ShiftRight: 'run', KeyX: 'run', KeyJ: 'run' };
addEventListener('keydown', e => {
  if (document.querySelector('dialog[open]')) return;
  if (KEY[e.code]) setTouch(false);
  if (e.code === 'KeyM') return toggleMute(); if (e.code === 'KeyP' || e.code === 'Escape') { if (running) pause(true); else if (!$('pause').hidden) pause(false); return; }
  const k = KEY[e.code]; if (!k || !running) return; e.preventDefault(); if (held.has(e.code)) return;
  held.add(e.code); keys[k] = 1; if (k === 'l' || k === 'r') lastDir = k === 'r' ? 1 : -1; if (k === 'j') press.j = 1; if (e.code === 'KeyX' || e.code === 'KeyJ') press.x = 1;
});
addEventListener('keyup', e => {
  if (e.key === 'Meta') { held.clear(); for (const k in keys) keys[k] = 0; return; }   // macOS swallows other keyups while Cmd is down
  const k = KEY[e.code]; if (!k) return; held.delete(e.code); keys[k] = [...held].some(c => KEY[c] === k) ? 1 : 0;
});
addEventListener('blur', () => { if (running && S.mode !== 'done') pause(true); }); document.addEventListener('visibilitychange', () => { if (document.hidden && running) pause(true); });
// ---- touch. `touch` follows whatever was used last, so hybrids get the right controls.
let touch = false; const buzz = ms => { try { if (touch) navigator.vibrate?.(ms); } catch {} };
function setTouch(v) { if (touch === v) return; touch = v; document.body.classList.toggle('touch', v); resize(); }
const stick = { id: null, ox: 0, oy: 0, el: $('stick'), knob: $('stick').firstElementChild, R: 46 };
function stickMove(e) {
  const R = stick.R, z = $('stickZone').getBoundingClientRect(); let dx = e.clientX - stick.ox, dy = e.clientY - stick.oy; const d = Math.hypot(dx, dy);
  if (d > R) { stick.ox += dx * (1 - R / d); stick.oy += dy * (1 - R / d); dx *= R / d; dy *= R / d; }   // base trails the thumb, so turning back is always one short move
  const x = dx / R, y = dy / R, down = y > .62 && Math.abs(x) < y * .8, dir = down || Math.abs(x) < .2 ? 0 : Math.sign(x);
  keys.l = dir < 0 ? 1 : 0; keys.r = dir > 0 ? 1 : 0; keys.d = down ? 1 : 0; if (dir) lastDir = dir; keys.run = dir && Math.abs(x) > (keys.run ? .62 : .78) ? 1 : 0;
  stick.el.style.left = stick.ox - z.left + 'px'; stick.el.style.top = stick.oy - z.top + 'px'; stick.knob.style.transform = `translate(${dx}px,${dy}px)`; stick.el.classList.toggle('run', !!keys.run);
}
function stickEnd() { stick.id = null; keys.l = keys.r = keys.d = keys.run = 0; stick.el.classList.remove('on', 'run'); stick.el.style.left = stick.el.style.top = stick.knob.style.transform = ''; }
$('stickZone').addEventListener('pointerdown', e => { e.preventDefault(); if (stick.id !== null) return; stick.id = e.pointerId; try { $('stickZone').setPointerCapture(e.pointerId); } catch {} stick.ox = e.clientX; stick.oy = e.clientY; stick.el.classList.add('on'); stickMove(e); });
$('stickZone').addEventListener('pointermove', e => { if (e.pointerId === stick.id) stickMove(e); });
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) $('stickZone').addEventListener(ev, e => { if (e.pointerId === stick.id) stickEnd(); });
const jumps = new Set();
$('jumpZone').addEventListener('pointerdown', e => { e.preventDefault(); if (e.target === $('tThrow')) { press.x = 1; buzz(12); $('tThrow').classList.add('on'); setTimeout(() => $('tThrow').classList.remove('on'), 120); return; } try { $('jumpZone').setPointerCapture(e.pointerId); } catch {} jumps.add(e.pointerId); keys.j = press.j = 1; buzz(8); $('tJump').classList.add('on'); });
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) $('jumpZone').addEventListener(ev, e => { if (jumps.delete(e.pointerId) && !jumps.size) { keys.j = 0; $('tJump').classList.remove('on'); } });
$('pad').addEventListener('contextmenu', e => e.preventDefault());
addEventListener('pointerdown', e => { if (e.pointerType === 'touch') setTouch(true); }, true);
if (document.fullscreenEnabled) {
  const buttons = document.querySelectorAll('[data-fullscreen]');
  function syncFullscreen() {
    for (const button of buttons) button.textContent = document.fullscreenElement ? 'Exit full screen' : 'Full screen';
  }
  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) return await document.exitFullscreen();
      await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
      await screen.orientation?.lock?.('landscape');
    } catch { /* The browser may refuse fullscreen or orientation locking. */ }
  }
  for (const button of buttons) {
    button.hidden = false;
    button.onclick = toggleFullscreen;
  }
  document.addEventListener('fullscreenchange', syncFullscreen);
  syncFullscreen();
}
function dropInput() { held.clear(); stickEnd(); jumps.clear(); $('tJump').classList.remove('on'); for (const k in keys) keys[k] = 0; }
function toggleMute() { Sound.mute(!Sound.muted); $('mute').textContent = Sound.muted ? 'Sound off' : 'Sound on'; $('mute').setAttribute('aria-pressed', Sound.muted); }
$('mute').onclick = e => { toggleMute(); e.currentTarget.blur(); }; $('pauseBtn').onclick = e => { e.currentTarget.blur(); pause(true); }; $('resume').onclick = () => pause(false);
$('levels').innerHTML = LEVELS.map((l, i) => `<button data-start="${i}" title="${l.name}" aria-label="${l.id} ${l.name}">${l.id}</button>`).join('');
for (const b of document.querySelectorAll('[data-open]')) b.onclick = () => {
  const panel = $(b.dataset.open);
  if (panel.id === 'scores') Scores.open(S.mode === 'done' ? { score: S.score, level: L.id, hero: player } : null);
  panel.showModal();
  panel.scrollTop = 0;
};
for (const b of document.querySelectorAll('[data-close]')) b.onclick = () => b.closest('dialog').close();
for (const b of document.querySelectorAll('[data-start]')) b.onclick = () => { b.closest('dialog')?.close(); Sound.pause(false); const v = b.dataset.start; v === 'next' ? start(levelIdx + 1, S) : v === 'snap' ? start(levelIdx, null, S.check) : start(v === 'same' ? levelIdx : +v); };
for (const b of document.querySelectorAll('[data-quit]')) b.onclick = toTitle;
addEventListener('resize', resize);
if (matchMedia('(pointer: coarse)').matches) setTouch(true);

$('foes').innerHTML = Object.entries(FOES).map(([k, f]) => `<li><span data-i="${k === 'cve' ? 'shell' : k}"></span><div><b>${f.name}</b><p>${f.how}</p><i aria-label="Threat ${f.threat} of 5">${[1, 2, 3, 4, 5].map(n => `<u class="${n <= f.threat ? 'on' : ''}"></u>`).join('')}</i></div></li>`).join('');
$('loot').innerHTML = [['log', 'Logs', '15 fire a detection'], ['coffee', 'Coffee', 'Wakes you up, takes a hit'], ['edr', 'EDR', 'Throw isolation packets'], ['energy', 'Energy drink', 'Faster. Much faster'], ['query', 'A query that works', 'Pulls in nearby logs'], ['pto', 'PTO approved', 'Untouchable for 10 s'], ['backup', 'Tested backup', 'An extra life']].map(i => `<li><span data-i="${i[0]}"></span><div><b>${i[1]}</b><p>${i[2]}</p></div></li>`).join('');
document.querySelectorAll('[data-i]').forEach(s => s.append(Art.icon(s.dataset.i, 44)));

const fonts = Promise.race([Promise.all(['30px "Jersey 10"', '18px "VT323"'].map(f => document.fonts.load(f))), new Promise(r => setTimeout(r, 2500))]).catch(() => {});
fonts.then(() => {
  selectPlayer(player);
  buildIrc();
  resize(); newGame(); $('h-best').textContent = best ? 'Best ' + best.toLocaleString('en') : ''; poseTitle(); requestAnimationFrame(t => { last = t; loop(t); });
  const b = $('go'); b.disabled = false; b.textContent = 'Start incident';
});
// Handle for the console and for automated play-throughs.
window.superHell = { step, draw, start, keys, press, die, get S() { return S; }, get neo() { return neo; }, get L() { return L; }, camera, get foes() { return foes; }, get apt() { return apt; }, get boss() { return boss; }, get shots() { return shots; }, set shots(v) { shots = v; }, set foes(v) { foes = v; }, at, takeItem: t => takeItem({ type: t, m: new THREE.Group() }), halt: () => { running = false; } };
}
