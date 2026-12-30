// All sound is synthesised: no samples, and the tunes are original.
const Sound = (() => {
  let ac, master, musicBus, sfxBus, noiseBuf, muted = false, timer, song = null, step = 0, nextT = 0, rate = 1;
  const SEMI = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const hz = n => { const m = /^([A-G])(#|b)?(\d)$/.exec(n); return 440 * 2 ** ((SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (m[3] - 4) * 12 - 9) / 12); };
  const seq = s => s.trim().split(/[\s|]+/);

  const SONGS = {
    // "Day 61": D minor stagger with a two-beat bass. One token is an eighth note.
    level: { bpm: 158, swing: .16, type: 'square',
      lead: seq(`D5 . A4 D5 . F5 E5 D5 | C#5 . D5 . A4 . . . | Bb4 . D5 F5 . A5 G5 F5 | E5 . C#5 . A4 . A4 C#5
                 D5 . A4 D5 . F5 G5 A5 | C6 . A5 . F5 . . F5 | G5 . Bb5 G5 E5 . C#5 E5 | D5 . . D5 D5 . . .
                 Bb5 - G5 . D5 . G5 . | E5 . G5 . C6 . Bb5 . | A5 - F5 . C5 . F5 . | D5 . F5 . Bb5 . A5 .
                 G5 A5 Bb5 . G5 . D5 . | C#5 E5 G5 . A5 . G5 . | F5 . E5 . D5 . A4 . | A4 C#5 E5 G5 A5 . . .`),
      harm: seq(`F4 . . F4 . A4 . F4 | E4 . F4 . F4 . . . | D4 . F4 Bb4 . D5 . Bb4 | C#4 . A4 . E4 . E4 A4
                 F4 . . F4 . A4 . D5 | A4 . F5 . C5 . . A4 | Bb4 . D5 Bb4 G4 . E4 G4 | F4 . . A4 F4 . . .
                 D5 - Bb4 . G4 . Bb4 . | C5 . E5 . G5 . E5 . | C5 - A4 . A4 . C5 . | Bb4 . D5 . F5 . D5 .
                 Bb4 C5 D5 . Bb4 . G4 . | G4 C#5 E5 . E5 . C#5 . | A4 . G4 . F4 . D4 . | C#4 E4 G4 A4 C#5 . . .`),
      bass: ['D2', 'D2', 'Bb1', 'A1', 'D2', 'F2', 'G2', 'D2', 'G2', 'C2', 'F2', 'Bb1', 'G2', 'A1', 'D2', 'A1'], drums: 'k.s.khs.' },
    // 1-2: creeping about under the raised floor.
    subnet: { bpm: 138, swing: .2, type: 'triangle',
      lead: seq(`A4 . C5 . E5 . D#5 . | E5 . . . C5 . A4 . | G4 . B4 . D5 . C#5 . | D5 . . . B4 . G4 .
                 F4 . A4 . C5 . E5 . | D#5 . E5 . C5 . A4 . | B4 . D5 . F5 . E5 . | G#4 . B4 . E4 . . .`),
      harm: seq(`. . A5 . . . A5 . | . . A5 . . G5 . . | . . G5 . . . G5 . | . . G5 . . F5 . .
                 . . F5 . . . F5 . | . . A5 . . . A5 . | . . F5 . . . D5 . | . . E5 . G#5 . B5 .`),
      bass: ['A2', 'A2', 'G2', 'G2', 'F2', 'A2', 'D2', 'E2'], drums: 'k.hsk.hh' },
    // 1-3: light, floating, billed by the second.
    cloud: { bpm: 164, swing: .1, type: 'square',
      lead: seq(`G5 . E5 G5 . C6 . B5 | A5 . F5 A5 . E5 . . | D5 . F5 A5 . C6 . A5 | B5 - . G5 . . D5 .
                 E5 . G5 B5 . D6 . C6 | A5 . C6 A5 . F5 . . | D5 E5 F5 . A5 . B5 . | C6 . G5 . E5 . C5 .`),
      harm: seq(`E5 . C5 E5 . G5 . G5 | F5 . C5 F5 . C5 . . | A4 . D5 F5 . A5 . F5 | G5 - . D5 . . B4 .
                 C5 . E5 G5 . B5 . G5 | F5 . A5 F5 . C5 . . | A4 C5 D5 . F5 . G5 . | E5 . E5 . C5 . G4 .`),
      bass: ['C2', 'F2', 'D2', 'G2', 'E2', 'F2', 'G2', 'C2'], drums: 'k.shk.sh' },
    // 1-4: production, Friday, 16:58.
    prod: { bpm: 176, swing: 0, type: 'sawtooth',
      lead: seq(`E4 F4 E4 . G4 . F4 . | E4 F4 E4 . Bb4 . A4 . | E4 F4 E4 . G4 . B4 . | C5 . B4 . G4 . F4 .
                 A4 Bb4 A4 . C5 . Bb4 . | A4 Bb4 A4 . D#5 . D5 . | E5 . D5 . B4 . G4 . | F4 . G4 . D#4 . . .`),
      harm: seq(`. . . B4 . . . C5 | . . . B4 . . . E5 | . . . B4 . . . E5 | . G5 . E5 . D5 . C5
                 . . . E5 . . . F5 | . . . E5 . . . A5 | . B5 . A5 . G5 . E5 | . C5 . D5 . B4 B4 B4`),
      bass: ['E2', 'E2', 'E2', 'F2', 'A2', 'A2', 'E2', 'B1'], drums: 'khskkhsk' },
    // 1-2: a keygen left running in 1999. Fast tracker arpeggios over a slow tune.
    irc: { bpm: 262, swing: 0, type: 'square',
      lead: seq(`A4 C5 E5 A5 E5 C5 A4 E5 | A4 C5 E5 A5 C6 A5 E5 C5 | F4 A4 C5 F5 C5 A4 F4 C5 | F4 A4 C5 F5 A5 F5 C5 A4
                 G4 B4 D5 G5 D5 B4 G4 D5 | G4 B4 D5 G5 B5 G5 D5 B4 | E4 G#4 B4 E5 B4 G#4 E4 B4 | E4 G#4 B4 E5 G#5 E5 B4 G#4`),
      harm: seq(`E6 - . . . . D6 . | C6 . . . A5 . . . | C6 - . . . . D6 . | E6 . . . C6 . . .
                 D6 - . . . . E6 . | F6 . . . D6 . . . | E6 - . . . . . . | G#5 . B5 . E6 . . .`),
      bass: ['A2', 'A2', 'F2', 'F2', 'G2', 'G2', 'E2', 'E2'], drums: 'k.h.s.h.' },
    // Corporate network: your call is important to us.
    hold: { bpm: 144, swing: .12, type: 'triangle',
      lead: seq(`E5 . . G5 . . B5 . | A5 . G5 . E5 . . . | F5 . . A5 . . C6 . | B5 . A5 . G5 . . .
                 E5 . . G5 . . B5 . | D6 . C6 . A5 . . . | F5 . E5 . D5 . G5 . | E5 . . . . . . .`),
      harm: seq(`. . B4 . . B4 . . | . . C5 . . C5 . . | . . C5 . . C5 . . | . . D5 . . D5 . .
                 . . B4 . . B4 . . | . . E5 . . E5 . . | . . A4 . . B4 . . | . . G4 . . C5 . .`),
      bass: ['C2', 'A2', 'D2', 'G2', 'C2', 'F2', 'G2', 'C2'], drums: 'k.hk.hs.' },
    // Under the VPN: the log room.
    vault: { bpm: 126, swing: 0, type: 'triangle',
      lead: seq('D4 . . F4 . . G#4 . | G4 . . . D4 . . . | D4 . . F4 . . A4 . | G#4 . . . . . . .'),
      harm: seq('. . D5 . . . . . | . . . . . . D5 . | . . D5 . . . . . | . . . . G#5 . G5 .'),
      bass: ['D2', 'D2', 'C2', 'Bb1'], drums: 'k..hk.h.' },
    // PTO approved: brief, unearned happiness.
    pto: { bpm: 208, swing: 0, type: 'square',
      lead: seq('F5 A5 C6 A5 F5 A5 C6 A5 | Bb5 D6 F6 D6 Bb5 D6 F6 D6 | G5 C6 E6 C6 G5 C6 E6 C6 | F5 A5 C6 F6 C6 A5 F5 C5'),
      harm: seq('A4 . C5 . A4 . C5 . | D5 . F5 . D5 . F5 . | E5 . G5 . E5 . G5 . | A4 . C5 . F5 . C5 .'),
      bass: ['F2', 'Bb2', 'C2', 'F2'], drums: 'khskkhsk' },
  };

  function init() {
    if (ac) { ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ac = new AC();
    master = ac.createGain(); master.gain.value = muted ? 0 : .8;
    const comp = ac.createDynamicsCompressor(); master.connect(comp); comp.connect(ac.destination);
    musicBus = ac.createGain(); musicBus.gain.value = .34; musicBus.connect(master);
    sfxBus = ac.createGain(); sfxBus.gain.value = .6; sfxBus.connect(master);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    timer = setInterval(tick, 30);
  }
  function tone(f, t, len, { type = 'square', vol = .3, to, bus = sfxBus, attack = .004 } = {}) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(.0008, t + len);
    o.connect(g); g.connect(bus); o.start(t); o.stop(t + len + .02);
  }
  function noise(t, len, { vol = .3, type = 'highpass', f = 4000, to, bus = sfxBus } = {}) {
    const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; fl.type = type; fl.frequency.setValueAtTime(f, t); if (to) fl.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + len);
    s.connect(fl); fl.connect(g); g.connect(bus); s.start(t, Math.random() * .5, len + .02);
  }
  function tick() {
    if (!song || ac.state !== 'running') return;
    if (nextT < ac.currentTime - .2) nextT = ac.currentTime + .05;   // tab slept: don't replay a burst
    while (nextT < ac.currentTime + .13) {
      const S = song, e = 30 / S.bpm / rate, i = step % S.lead.length, t = nextT + (step % 2 ? e * S.swing : 0), b = musicBus;
      const hold = (a, k) => a[(k + 1) % a.length] === '-' ? 2.1 : 1;
      if (/[A-G]/.test(S.lead[i])) tone(hz(S.lead[i]), t, e * .95 * hold(S.lead, i), { type: S.type, vol: .26, bus: b });
      if (/[A-G]/.test(S.harm[i])) tone(hz(S.harm[i]), t, e * .7 * hold(S.harm, i), { type: 'square', vol: .1, bus: b });
      const root = hz(S.bass[(i >> 3) % S.bass.length]), k = i % 8;
      if (k % 2 === 0) tone(root * [2, 4, 3, 4][k / 2] / 1, t, e * 1.3, { type: 'triangle', vol: .5, bus: b });
      const dr = S.drums[k];
      if (dr === 'k') tone(150, t, .12, { type: 'sine', to: 42, vol: .7, bus: b });
      if (dr === 's') noise(t, .11, { vol: .28, type: 'bandpass', f: 1900, bus: b });
      noise(t, .03, { vol: dr === 'h' ? .14 : .06, f: 8000, bus: b });
      nextT += e; step++;
    }
  }
  function music(name, r = 1) {
    if (!ac) return; rate = r;
    const s = name ? SONGS[name] : null; if (s === song) return;
    song = s; step = 0; nextT = ac.currentTime + .06;
  }
  const run = (notes, gap, o = {}) => { const t = ac.currentTime + (o.at || 0); notes.forEach((n, i) => n && tone(hz(n), t + i * gap, o.len || gap * 1.4, o)); };
  const FX = {
    jump: t => tone(210, t, .17, { to: 620, vol: .2 }),
    // Pitch climbs a pentatonic scale with the streak, so a clean line of logs plays itself a tune.
    log: (t, n = 0) => { const f = 659 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24][Math.min(n, 10)] / 12); noise(t, .02, { vol: .25 }); tone(f, t, .06, { vol: .15 }); tone(f * 1.5, t + .055, .2, { vol: .15 }); },
    detect: () => { run(['D5', 'A5', 'D6', 'F6', 'A6'], .05, { vol: .18, len: .22 }); run(['D3', 'A3', 'D4'], .05, { type: 'triangle', vol: .35, len: .3 }); },
    energy: t => { noise(t, .09, { vol: .4, f: 5000 }); tone(180, t + .1, .5, { type: 'sawtooth', to: 1500, vol: .16 }); run(['E6', 'E6', 'E6', 'A6'], .05, { at: .5, vol: .16 }); },
    query: () => run(['C5', 'E5', 'G5', 'B5', 'D6', 'G6'], .07, { type: 'triangle', vol: .3, len: .35 }),
    capture: t => { tone(300, t, .09, { to: 80, vol: .4 }); noise(t + .07, .05, { vol: .5, type: 'bandpass', f: 2600 }); tone(1300, t + .09, .12, { type: 'triangle', vol: .3 }); tone(1950, t + .1, .16, { type: 'triangle', vol: .18 }); },
    bump: t => tone(130, t, .1, { to: 70, vol: .35 }),
    smash: t => { noise(t, .25, { vol: .5, type: 'lowpass', f: 3000, to: 300 }); tone(120, t, .15, { to: 45, vol: .3 }); },
    sprout: () => run(['G4', 'C5', 'E5', 'G5'], .055, { vol: .16 }),
    coffee: () => { noise(ac.currentTime, .22, { vol: .2, type: 'bandpass', f: 700, to: 2600 }); run(['A4', 'C5', 'E5', 'A5', 'C6', 'E6'], .06, { vol: .18, at: .12 }); },
    edr: () => run(['D5', 'F5', 'A5', 'D6', 'A5', 'D6', 'F6'], .055, { vol: .18 }),
    backup: () => run(['E5', 'G5', 'E6', 'C6', 'D6', 'G6'], .085, { vol: .18 }),
    throw: t => { tone(900, t, .09, { to: 320, vol: .18 }); noise(t, .04, { vol: .12 }); },
    kick: t => { tone(240, t, .08, { to: 520, vol: .3 }); noise(t, .05, { vol: .3 }); },
    hurt: t => { tone(420, t, .1, { to: 200, vol: .3 }); tone(320, t + .11, .22, { to: 90, vol: .3 }); },
    pipe: t => [0, .13, .26].forEach(d => tone(340, t + d, .1, { to: 110, vol: .26 })),
    snapshot: t => { noise(t, .04, { vol: .4 }); noise(t + .09, .05, { vol: .35 }); run(['C5', 'G5', 'C6'], .08, { at: .15, vol: .18 }); },
    snore: t => tone(85, t, .8, { type: 'sawtooth', to: 58, vol: .07, attack: .3 }),
    page: t => [0, .14, .28, .7, .84, .98].forEach(d => tone(2093, t + d, .1, { vol: .2 })),
    warn: () => run(['A5', 'D5', 'A5', 'D5'], .1, { vol: .2 }),
    mail: t => tone(700, t, .12, { to: 1100, type: 'triangle', vol: .16 }),
    // OWNED: impact, the floor dropping out, then a slow bell.
    owned: t => { noise(t, .35, { vol: .7, type: 'lowpass', f: 2200, to: 90 }); tone(140, t, 1.1, { type: 'sine', to: 28, vol: .8 }); run(['D3', 'G#3'], .001, { type: 'sawtooth', vol: .13, len: 2.2, at: .28 }); run(['D4', '', 'C#4', '', 'A3'], .24, { type: 'triangle', vol: .26, len: .9, at: .45 }); tone(55, t + .3, 2.2, { type: 'sawtooth', to: 36, vol: .22, attack: .2 }); },
    die: () => { run(['A5', 'F5', 'D5', 'C#5', 'C5', 'B4', 'Bb4', 'A4'], .11, { vol: .22 }); tone(110, ac.currentTime + .95, .8, { type: 'sawtooth', to: 38, vol: .3 }); },
    over: () => run(['D5', '', 'A4', '', 'F4', 'G4', 'F4', 'E4', 'D4'], .2, { vol: .2, len: .34 }),
    slide: t => tone(1200, t, .9, { to: 180, vol: .16 }),
    clang: t => { noise(t, .3, { vol: .5, type: 'bandpass', f: 1500 }); [523, 811, 1187, 1730].forEach(f => tone(f, t, .9, { type: 'triangle', vol: .16 })); },
    win: () => { run(['D5', 'F5', 'A5', 'D6', 'C6', 'A5', 'C6', 'D6', '', 'F6', '', 'D6'], .115, { vol: .2, len: .2 }); run(['F4', 'A4', 'D5', 'F5', 'E5', 'C5', 'E5', 'F5', '', 'A5', '', 'F5'], .115, { vol: .12, len: .2 }); run(['D3', '', 'D3', '', 'C3', '', 'C3', '', '', 'D3', '', 'D3'], .115, { type: 'triangle', vol: .4, len: .2 }); },
    modem: t => { [1209, 1477, 852, 1336, 941].forEach((f, i) => tone(f, t + i * .06, .055, { type: 'sine', vol: .16 })); tone(2100, t + .34, .35, { type: 'sine', vol: .12 }); noise(t + .7, .3, { vol: .16, type: 'bandpass', f: 1700, to: 2600 }); tone(980, t + .7, .3, { type: 'sawtooth', to: 1650, vol: .07 }); },
    ticket: () => run(['G5', 'B5', 'D6', 'G6'], .06, { vol: .2 }),
    roast: t => { noise(t, .9, { vol: .5, type: 'bandpass', f: 500, to: 2400 }); run(['E4', 'G4', 'B4', 'E5', 'G5', 'B5', 'E6'], .06, { vol: .18, at: .1, len: .3 }); },
    slap: t => { noise(t, .07, { vol: .7, type: 'bandpass', f: 1100 }); tone(260, t, .09, { to: 120, vol: .3 }); },
    bill: t => { noise(t, .3, { vol: .35, type: 'lowpass', f: 900, to: 200 }); tone(110, t, .3, { type: 'sawtooth', to: 60, vol: .2 }); },
    crumble: t => { noise(t, .18, { vol: .25, type: 'bandpass', f: 600 }); tone(500, t, .25, { to: 120, vol: .12 }); },
    roar: t => { tone(95, t, .7, { type: 'sawtooth', to: 48, vol: .4 }); tone(101, t, .7, { type: 'square', to: 40, vol: .2 }); noise(t, .5, { vol: .2, type: 'lowpass', f: 700 }); },
    bosshit: t => { tone(700, t, .3, { type: 'sawtooth', to: 90, vol: .3 }); noise(t, .12, { vol: .4 }); tone(1500, t + .05, .1, { vol: .15 }); },
    revoke: t => { noise(t, .05, { vol: .6 }); tone(880, t + .05, 1.3, { type: 'sawtooth', to: 30, vol: .28 }); tone(440, t + .05, 1.3, { to: 28, vol: .2 }); },
    lullaby: () => run(['A5', 'F5', 'D5', 'F5', 'E5', 'C5', 'A4', '', 'D5'], .24, { type: 'triangle', vol: .22, len: .5 }),
  };
  return {
    init, music, get muted() { return muted; },
    fx: (n, a) => { if (ac && ac.state === 'running' && !muted) FX[n](ac.currentTime + .001, a); },
    mute: v => { muted = v; if (master) master.gain.setTargetAtTime(v ? 0 : .8, ac.currentTime, .02); },
    pause: v => { if (ac) v ? ac.suspend() : ac.resume(); },
  };
})();
