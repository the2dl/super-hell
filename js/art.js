// Pixel art as text, extruded into voxel meshes. Edit the ASCII to change a character.
const Art = (() => {
  const PAL = {
    // neo
    h: 0x2b1d1a, s: 0xe9bd9c, S: 0xc99578, b: 0x7a4a78, w: 0xffffff, k: 0x1a0f16, t: 0xa98672,
    g: 0x4f86ad, G: 0x35617f, L: 0xffe9d0, y: 0xffd23f, W: 0xfff6ea, j: 0x2c3350, J: 0x1d2238, o: 0xf3efe6,
    // things
    c: 0x9aa0ae, C: 0x5d6272, p: 0xfff1dc, P: 0xe0c7a8, r: 0xe8323c, R: 0xa01626, l: 0xb9a48c,
    f: 0xff8a1f, F: 0xffd23f, Y: 0xffc928, m: 0x57c22d, M: 0x2f7d1c, n: 0x3a3f63, N: 0x272b48,
    q: 0xff3ea5, z: 0x7dffcf, Z: 0x1d8f78, B: 0x2a66d9, v: 0x3a1f3d, V: 0x24112a, e: 0xff2b2b, x: 0x8a5a34, u: 0x1fb5a8,
  };
  const GLOW = new Set(['z', 'q', 'e', 'F']);           // drawn unlit so they read as light
  const BULGE = { k: 1, w: 1, e: 1, y: 1, r: 1, q: 1, W: 1, b: 1 };

  const SPR = {
    // One head per state of mind. Same outline, so they swap in place.
    trinityHead: [
      '.vvv........', 'vqqvvVVVV...', 'vvvzVVVVVVV.', '.vzVVVvvVVV.', '.VVVVVsssss.',
      '.VVVsssSSSs.', '.VVsssssSks.', '.VVsysssbbss', '.VVVssssssss', '.VVVsssskks.', '..VV.sssss..'],
    trinityAwake: [
      '.vvv........', 'vqqvvVVVV...', 'vvvzVVVVVVV.', '.vzVVVvvVVV.', '.VVVVVsskkk.',
      '.VVVsssswws.', '.VVssssswks.', '.VVsysssswss', '.VVVssssssss', '.VVVssskkqs.', '..VV.sssss..'],
    trinityWired: [
      'v.v.v..V.V..', 'vqqvvVVVVVV.', 'vvvzVVVVVVV.', '.vzVVVvkkkk.', '.VVVVVsrwww.',
      '.VVVsssWwww.', '.VVssssWwkwr', '.VVsyssrwwws', '.VVVssssssss', '.VVVsskwkwk.', '..VV.skkkk..'],
    trinityShades: [
      '.vvv........', 'vqqvvVVVV...', 'vvvzVVVVVVV.', '.vzVVVvvVVV.', '.VVVVVsssss.',
      '.VVkkkkkkkkk', '.VVssskkFkk.', '.VVsysskkkss', '.VVVssssssss', '.VVVsswwwws.', '..VV.sswss..'],
    trinitySleep: [
      '.vvv........', 'vqqvvVVVV...', 'vvvzVVVVVVV.', '.vzVVVvvVVV.', '.VVVVVsssss.',
      '.VVVssssSSs.', '.VVsssssssss', '.VVsysskkkss', '.VVVssssbbss', '.VVVsssskkq.', '..VV.sssks..'],
    trinityBody: [
      '..zzzzzzz.', '.ZuuuuzuZ.', 'ZZuuuuzuuu', 'ZuuuuuzWWu', 'ZuuuuuzWqu', 'ZZuuuuzuuu', 'ZZZuuuZuZZ', '.ZZZZZZZZ.'],
    trinityArm: ['uuu.', 'uuu.', 'Zuu.', 'Zuu.', 'zzz.', '.ss.'],
    trinityLeg: ['NNNN.', 'NNNN.', 'VNNN.', 'VVNN.', 'qqqq.', 'ooooo'],

    neoHead: [ // two months in: heavy lid, purple bags, stubble
      '..h..hh.h...', '.hhhhhhhhhh.', 'hhhhhhhhhhh.', 'hhhhhhhhsh..', 'hhhhsssssss.', 'hhsssssSSSs.',
      'hssSssssSks.', '.hsSssssbbss', '.hsssssssbss', '..ssstttttt.', '...ssttkkt..'],
    neoAwake: [ // coffee: eye open, bags gone, small smile
      '..h..hh.h...', '.hhhhhhhhhh.', 'hhhhhhhhhhh.', 'hhhhhhhhhh..', 'hhhhsssskkk.', 'hhsssssswws.',
      'hssSsssswks.', '.hsSssssswss', '.hssssssssss', '..sssttktkt.', '...ssttkkt..'],
    neoWired: [ // energy drink: hair up, eye enormous, gritted teeth
      'h.h.hh.hh.h.', '.hhhhhhhhhh.', 'hhhhhhhhhhh.', 'hhhhhhhkkkk.', 'hhhssssrwww.', 'hhsssssWwww.',
      'hssSsssWwkwr', '.hsSsssrwwws', '.hssssssssss', '..ssskwkwkw.', '...sskkkkk..'],
    neoShades: [ // PTO: sunglasses, grin
      '..h..hh.h...', '.hhhhhhhhhh.', 'hhhhhhhhhhh.', 'hhhhhhhhhh..', 'hhhhsssssss.', 'hkkkkkkkkkkk',
      'hssSsskkFkk.', '.hsSssskkkss', '.hssssssssss', '..sstwwwwwt.', '...ssttwwt..'],
    neoSleep: [ // out cold
      '..h..hh.h...', '.hhhhhhhhhh.', 'hhhhhhhhhhh.', 'hhhhhhhhsh..', 'hhhhsssssss.', 'hhssssssSSs.',
      'hssSssssssss', '.hsSssskkkss', '.hssssssbbss', '..ssstttkkt.', '...sstttkt..'],
    neoBody: [
      '..ggggggg.', '.GgggLgLg.', 'GGggggLggg', 'GggggyWWgg', 'GggggyWWgg', 'GGgggggggg', 'GGGgggggGG', '.GGGGGGGG.'],
    neoArm: ['ggg.', 'ggg.', 'Ggg.', 'Ggg.', 'GGg.', '.ss.'],
    neoMug: ['ooo..', 'ooooo', 'oro.o', 'ooooo', 'ooo..'],
    neoLeg: ['jjjj.', 'jjjj.', 'Jjjj.', 'Jjjj.', 'oooo.', 'ooooo'],

    exception: [
      '....cccccc....', '..cccCCCCccc..', '.pppppppppppp.', '.pkkppppppkkp.', '.ppkkppppkkpp.', '.ppwkppppkwpp.',
      '.ppwkppppkwpp.', '.pppppppppppp.', '.ppprrrrrrppp.', '.pprrwrwrrrpp.', '.pppppppppppp.', '.plllllllpppp.', '.pllllllllllp.', '.PPPPPPPPPPPP.'],
    optimist: [
      '....F..F......', '..f.ff.f..f...', '..ffFffFfff...', '...YYYYYYYY...', '..YYYYYYYYYY..', '.YYkkYYYYkkYY.', '.YYkwYYYYkwYY.',
      '.YYkkYYYYkkYY.', '.YYYYYYYYYYYY.', '.YkYYYYYYYYkY.', '.YkkwwwwwwkkY.', '..YYkkkkkkYY..', '...YYYrrYYY...', '.....rrr......', '......rr......'],
    shell: [
      '.....mmmm.....', '...mmMMMMmm...', '..mMmmmmmmMm..', '.mmmrrrrrrmmm.', '.mMmmrrrrmmMm.', 'mmmmmmrrmmmmmm', 'MmmmmmmmmmmmmM', 'MMMMMMMMMMMMMM', '.pppppppppppp.'],
    bugHead: ['k...k', '.k.k.', 'MMMMM', 'MwkMM', 'MwkMM', 'MMMMM', '.kkk.'],
    meeting: [
      '..C........C..', 'rrCrrrrrrrrCrr', 'rrrrrrrrrrrrrr', 'RRRRRRRRRRRRRR', 'ppkkppppppkkpp', 'pppkkppppkkppp', 'pppwkppppkwppp',
      'pppppppppppppp', 'ppppkkkkkkpppp', 'pppkppppppkppp', 'pBpBpBpBpBpBpp', 'pppppppppppppp', 'PPPPPPPPPPPPPP'],
    wing: ['..ww', '.www', 'wwwW', 'wwWW', '.WWW', '..WW'],
    exec: [
      '....hhhhhhh...', '...hhhhhhhhh..', '...hssssssss..', '...sskkskkss..', '...sswkswkss..', '...sssssssss..', '...ssskkksss..',
      '....sssssss...', '..nnnnwrwnnnn.', '.nnnnnwrwnnnnn', '.nnNnnnrnnnNnn', '.nnNnnnrnnnNnn', '.ssNnnnnnnnNss', '...NNNNNNNNN..'],
    agent: [
      '......qq......', '......cc......', '..wwwwwwwwww..', '.wwwwwwwwwwww.', '.wVVVVVVVVVVw.', '.wVqqVVVVqqVw.', '.wVqqVVVVqqVw.',
      '.wVVVVVVVVVVw.', '.wVqVVVVVVqVw.', '.wVVqqqqqqVVw.', '.WWWWWWWWWWWW.', '..cccccccccc..', '.C..C....C..C.', 'C..C......C..C'],
    ransom: [
      '.....cccccc.....', '....cc....cc....', '....cc....cc....', '....cc....cc....', 'c.rrrrrrrrrrrr.c', '.crrrrrrrrrrrrc.', '..rkkrrrrrrkkr..',
      'ccrrkkrrrrkkrrcc', '..rrFkrrrrkFrr..', '.crrrrrrrrrrrrc.', 'c.rrkwkwkwkwrr.c', '..rrrkkkkkkrrr..', '..RRRRRRRRRRRR..', '..c..c....c..c..'],
    phish: [
      '......cc......', '.....c..c.....', '........c.....', '....BBBBBB....', '...BBBBBBBB...', '..BBwwBBwwBB..', '..BBwkBBkwBB..', '..BBBBBBBBBB..',
      '..BkwkwkwkwB..', '..BBkkkkkkBB..', '..BppppppppB..', '..BpPppppPpB..', '..BppPppPppB..', '..BpppPPpppB..', '...BBBBBBBB...', '....BBBBBB....', '....BBBBBB....', '....BBBBBB....'],
    apt: [
      '......vvvv......', '....vvvvvvvv....', '...vvvvvvvvvv...', '...vVVVVVVVVv...', '..vvVVVVVVVVvv..', '..vvVeeVVeeVvv..', '..vvVeeVVeeVvv..',
      '..vvVVVVVVVVvv..', '...vVVwwwwVVv...', '...vvVVVVVVvv...', '..vvvvvvvvvvvv..', '.vvvvvvvvvvvvvv.', '.vvVvvvvvvvvVvv.', '.vvVCCCCCCCCVvv.',
      '.vvVCCzzzzCCVvv.', '..vvCCCCCCCCvv..', '...vvvvvvvvvv...', '...vvv....vvv...', '...kkk....kkk...'],
    shadow: [ // Shadow IT, on the move
      '....VVVVVV....', '..VVvvvvvvVV..', '.VvvvvvvvvvvV.', '.VvFFvvvvFFvV.', 'VvvFFFvvFFFvvV', 'VvvvFFvvFFvvvV', 'VvvvvvvvvvvvvV',
      'VvvwwwwwwwwvvV', 'VvvwkwkwkwkvvV', 'VvvvwwwwwwvvvV', 'VvvvvvvvvvvvvV', 'VvCCCCCCCCCCvV', 'VvCzCCCCCCrCvV', '.VCCCCCCCCCCV.', '.VvV.VvvV.VvV.', '..V...VV...V..'],
    shadowShy: [ // spotted: just a normal server, nothing to see
      '....VVVVVV....', '..VVvvvvvvVV..', '.VvvvvvvvvvvV.', '.VvvvvvvvvvvV.', 'VvkkkvvvvkkkvV', 'VvvvvvvvvvvvvV', 'VvvvvvvvvvvvvV',
      'VvvvvvkkvvvvvV', 'VvvvvvkkvvvvvV', 'VvvvvvvvvvvvvV', 'VvvvvvvvvvvvvV', 'VvCCCCCCCCCCvV', 'VvCCCCCCCCCCvV', '.VCCCCCCCCCCV.', '.VvV.VvvV.VvV.', '..V...VV...V..'],
    auditor: [
      '...ccccccc....', '..cccccccccc..', '..cssssssssc..', '..skkkskkkss..', '..skwkskwkss..', '..skkkskkkss..', '...sssssssss..', '...sskkkkss...',
      '....sssssss...', '..xxxwuwxxxx..', '.xxxxwuwxxxxx.', '.xxpppppxxxxx.', '.sxpkkkpxxxxs.', '..xpkkppxxxx..', '..xpkkkpxxxx..', '...pppppxxx...'],
    sheet: ['ppppppp', 'pkkkkpp', 'ppppppp', 'pkkkkkp', 'ppppppp', 'pkkpprp', 'ppppppp'],
    bill: [ // Cloud Bill, inbound
      '....kkkkkkkkkk..', '..kkBBBBBBBBBkc.', '.kBBBBBBBBBBBkcc', 'kBBwwBBBFBBBBkcc', 'kBwwkBBFFFBBBkcc', 'kBwwkBFBFBBBBkcc', 'kBBwwBBFFFBBBkcc', 'kBBBBBBBFBFBBkcc', 'kwkwkBBFFFBBBkcc', '.kwkwBBBFBBBBkcc', '..kkBBBBBBBBBkc.', '....kkkkkkkkkk..'],
    pager: ['kkkkkkk', 'kFFFFFk', 'kFrFrFk', 'kFFFFFk', 'kkkkkkk', 'keekCCk', 'kkkkkkk'],
    reply: [
      '...rrrrrr...', '..rwwwwwwr..', '.rwwwwwwwwr.', 'rwwwwwwwwwwr',
      'BByyyyyyyyBB', 'ByByyyyyyByB', 'ByyByyyyByyB', 'ByyyByyByyyB',
      'ByyyyBByyyyB', 'ByykkBykkyyB', 'ByyykyykyyyB', 'BBBBBBBBBBBB'],
    autoSave: [
      '....qq......qq....', '.....qq....qq.....', '......qqqqqq......',
      '..VVVVVVVVVVVVVV..', '.VqqqccccccccqqqV.', '.VqqqccVVVcccqqqV.',
      '.VqqqccVVVcccqqqV.', '.VqqqccccccccqqqV.', '.VqqqqqqqqqqqqqqV.',
      '.VqWWWWWWWWWWWWqV.', 'VVqWWkkWWWWkkWWqVV', 'yVqWwkkwWWwkkwWqVy',
      'yVqWWWWWWWWWWWWqVy', '.VqWbbWWWWWWbbWqV.', '.VqWWWkWWWWkWWWqV.',
      '.VqWWWWkkkkWWWWqV.', '.VqWWWWWWWWWWWWqV.', '.VqBBBBBBBBBBBBqV.',
      '.VVVVVVVVVVVVVVVV.', '...VVV......VVV...', '..yyyy......yyyy..'],
    disk: ['qqccccqq','qqcVVcqq','qqccccqq','qqqqqqqq','qWWWWWWq','qWBBBBWq','qWWWWWWq','VVVVVVVV'],
    boss: [ // the model that started all of this
      '....F....F....F.....', '....FF..FFF..FF.....', '....FFFFFFFFFFF.....', '....FeFFFqFFFeF.....', '...cccccccccccccc...', '..cwwwwwwwwwwwwwwc..', '.cwwwwwwwwwwwwwwwwc.', '.cwVVVVVVVVVVVVVVwc.',
      'ccwVkVVVVVVVVVVkVwcc', 'cCwVqkkVVVVVVkkqVwCc', 'cCwVqqqkVVVVkqqqVwCc', 'cCwVqwqqVVVVqwqqVwCc', 'ccwVqqqqVVVVqqqqVwcc', '.cwVVVVVVVVVVVVVVwc.', '.cwVwVwVwVwVwVwVVwc.', '.cwVwwwwwwwwwwwwVwc.', '.cwVVwVwVwVwVwVVVwc.',
      '.cwVVVVVVVVVVVVVVwc.', '..cWWWWWWWWWWWWWWc..', '...CCCCCCCCCCCCCC...', '..C.CC..C..C..CC.C..', '.C..C..CC..CC..C..C.', '.C.CC..C....C..CC.C.', 'CC.C..CC....CC..C.CC'],
    eggdrop: [ // the channel bot, still up since 1998
      '......ww......', '....wwwwww....', '...wwwwwwww...', '..wwwwwwwwwW..', '..wwwwwwwwwW..', '.wkkwwwwwkkwW.', '.wwkkwwwkkwwW.', '.wwwkwwwkwwwW.', '.wwwwwyywwwwW.', '.wwwwyyyywwwW.', '.uuuuuuuuuuuu.', '.uVuVuVuVuVuu.', '..uuuuuuuuuu..', '..WwwwwwwwWW..', '....WWWWWW....'],
    xdcc: [
      '..cccccccccccc..', '.cPPPPPPPPPPPPc.', '.cPkkkkkkkkkkPc.', '.cPkzzkzzzkzkPc.', '.cPkzkkzkkkzkPc.', '.cPkkkkkkkkkkPc.', '.cPkekkkkkkekPc.', '.cPkeekkkkeekPc.', '.cPkkkzzzzkkkPc.', '.cPkkkkkkkkkkPc.', '.cPPPPPPPPPPPPc.', '.cPkkkkkkPPzPPc.', '.cPPPPPPPPPFPPc.', '..CCCCCCCCCCCC..'],
    cab: [ // Change Advisory Board
      '..xxxxxxxxxxxx..', '.xppppppppppppx.', '.xpkkppppppkkpx.', '.xppkkppppkkppx.', '.xppwkppppkwppx.', '.xppppppppppppx.', '.xppkkkkkkkkppx.', '.xppppppppppppx.', '.xrrrrrrrrrrrrx.', '.xrwrwwrwrwwrrx.', '.xrrrrrrrrrrrrx.', '.xpBppBppBppBpx.', '.xppppppppppppx.', '..xxxxxxxxxxxx..'],
    kerb: [ // Kerberos: three heads, one weak service account
      '.k.k...k.k...k.k', '.vvv...vvv...vvv', 'vevv..vevv..vevv', 'vvvvv.vvvvv.vvvv', 'kwwvv.kwwvv.kwwv', '..vvv..vvv..vvv.', '..rrr..rrr..rrr.', '...vvvvvvvvvvvv.', '..vvvvvvvvvvvvvv', '..vvVvvvvvvVvvvv', '..vvVvvvvvvVvvv.', '..vv.vv..vv.vv..', '..kk.kk..kk.kk..'],
    trout: ['...........u....', '..BBBBBBB..uu.u.', '.BBuBBuBBBBuuuu.', 'BkBBuBBuBBBBuuu.', 'BBBBBBBBBBBBuu..', '.ppppppppppBuuu.', '..ppppppp..u..u.'],
    ticket: ['FFFFFFFFFF', 'FyyyyyyyyF', 'yFyrryrryF', 'FyyyyyyyyF', 'yFyrrrryFy', 'FyyyyyyyyF', 'FFFFFFFFFF'],
    foot: ['kkkk.', 'kkkkk'],

    log: ['zzzzzz..', 'zZZzzzz.', 'zzzzzzzz', 'zZZZZZzz', 'zzzzzzzz', 'zZZZZzzz', 'zzzzzzzz', 'zZZZZZZz', 'zzzzzzzz'],
    coffee: ['..W...W...', '...W...W..', '..W...W...', '..........', 'oooooooo..', 'oxxxxxxooo', 'oooooooo.o', 'oorrrroo.o', 'oorrrroooo', 'oooooooo..', '.oooooo...'],
    edr: ['..uuuuuuuu..', '.uwwwwwwwwu.', 'uwuuuuuuuuwu', 'uwuuuuuuwuwu', 'uwuuuuuwwuwu', 'uwuwuuwwuuwu', 'uwuwwwwuuuwu', '.uwuwwuuuwu.', '.uwuuuuuuwu.', '..uwuuuuwu..', '...uwwwwu...', '....uuuu....'],
    energy: ['.CccccC.', '.cccccc.', 'zzzzzzzz', 'zVVVVVVz', 'zVVFFVVz', 'zVFFVVVz', 'zVFFFFVz', 'zVVVFFVz', 'zVVFFVVz', 'zVVFVVVz', 'zVVVVVVz', 'zzzzzzzz', '.cccccc.'],
    query: ['...qqqqq....', '..qwwwwwq...', '.qwzzzzwwq..', '.qwwwwwwwq..', '.qwzzzwwwq..', '.qwwwwwwwq..', '..qwwwwwq...', '...qqqqqq...', '........xx..', '.........xx.', '..........xx'],
    pto: ['...mm..mm...', '.mmmmmmmmmm.', 'mm.mmmmmm.mm', 'm..mxxmmm..m', '...m.xx.mm..', '.....xx..m..', '....xx......', '....xx......', '...xxx......', 'FFFFFFFFFFFF', '.FFFFFFFFFF.', 'BBBBBBBBBBBB'],
    backup: ['BBBBBBBBBB.', 'BBccccccBBB', 'BBcckkccBBB', 'BBcckkccBBB', 'BBccccccBBB', 'BBBBBBBBBBB', 'BwwwwwwwwwB', 'BwmmmmmmmwB', 'BwwwwwwwwwB', 'BwwwwwwwwwB', 'BBBBBBBBBBB'],
    packet: ['.uu.', 'uwwu', 'uwwu', '.uu.'],
    mail: ['pppppppp', 'pPppppPp', 'ppPppPpp', 'pppPPppp', 'pppprppp', 'pppppppp'],
    cage: ['cccccccccccccccc', 'CCCCCCCCCCCCCCCC', 'c..c..c..c..c..c', 'c..c..c..c..c..c', 'c..c..c..c..c..c', 'c..c..c..c..c..c', 'c..c..c..c..c..c', 'c..c..c..c..c..c', 'c..c..c..c..c..c',
      'c..c..c..c..c..c', 'c..c..c..c..c..c', 'c..c..c..c..c..c', 'c..c..c..c..c..c', 'c..c..c..c..c..c', 'CCCCCCCCCCCCCCCC', 'cccccccccccccccc'],
  };

  const geoCache = {};
  // Origin is bottom centre. depth is in pixels.
  function geo(name, depth = 5, px = 1 / 14, bulge = true) {
    const key = name + depth + px + bulge;
    if (geoCache[key]) return geoCache[key];
    const rows = SPR[name], H = rows.length, W = Math.max(...rows.map(r => r.length));
    const at = (x, y) => { const c = (rows[y] || '')[x]; return c && c !== '.' && c !== ' ' ? c : null; };
    const buf = [{ p: [], n: [], c: [] }, { p: [], n: [], c: [] }], col = new THREE.Color();
    const quad = (b, a, n, cc) => {
      for (const i of [0, 1, 2, 0, 2, 3]) { b.p.push(...a[i]); b.n.push(...n); b.c.push(cc.r, cc.g, cc.b); }
    };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const ch = at(x, y); if (!ch) continue;
      const g = GLOW.has(ch) ? 1 : 0, b = buf[g];
      const bu = bulge && BULGE[ch] ? 1 : 0, d = (depth / 2 + bu * .6) * px;
      const x0 = (x - W / 2) * px, x1 = x0 + px, y1 = (H - y) * px, y0 = y1 - px;
      col.setHex(PAL[ch] ?? 0xff00ff);
      const same = c => c && (!bu || BULGE[c]);
      quad(b, [[x0, y0, d], [x1, y0, d], [x1, y1, d], [x0, y1, d]], [0, 0, 1], col);
      quad(b, [[x1, y0, -d], [x0, y0, -d], [x0, y1, -d], [x1, y1, -d]], [0, 0, -1], col);
      if (!same(at(x - 1, y))) quad(b, [[x0, y0, -d], [x0, y0, d], [x0, y1, d], [x0, y1, -d]], [-1, 0, 0], col);
      if (!same(at(x + 1, y))) quad(b, [[x1, y0, d], [x1, y0, -d], [x1, y1, -d], [x1, y1, d]], [1, 0, 0], col);
      if (!same(at(x, y - 1))) quad(b, [[x0, y1, d], [x1, y1, d], [x1, y1, -d], [x0, y1, -d]], [0, 1, 0], col);
      if (!same(at(x, y + 1))) quad(b, [[x0, y0, -d], [x1, y0, -d], [x1, y0, d], [x0, y0, d]], [0, -1, 0], col);
    }
    const G = new THREE.BufferGeometry();
    for (const [attr, k] of [['position', 'p'], ['normal', 'n'], ['color', 'c']])
      G.setAttribute(attr, new THREE.Float32BufferAttribute(buf[0][k].concat(buf[1][k]), 3));
    const n0 = buf[0].p.length / 3, n1 = buf[1].p.length / 3;
    G.addGroup(0, n0, 0); G.addGroup(n0, n1, 1);
    return geoCache[key] = G;
  }
  const lit = new THREE.MeshLambertMaterial({ vertexColors: true });
  const glow = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
  function mesh(name, depth, px, mat = lit) {
    const m = new THREE.Mesh(geo(name, depth, px), [mat, glow]);
    m.castShadow = true; return m;
  }
  // Flat 2D version of a sprite, used by the threat list on the title screen.
  function icon(name, size = 48) {
    const rows = SPR[name], W = Math.max(...rows.map(r => r.length)), H = rows.length, n = Math.max(W, H);
    const c = document.createElement('canvas'); c.width = c.height = n * 4; c.style.width = c.style.height = size + 'px';
    const g = c.getContext('2d');
    rows.forEach((r, y) => [...r].forEach((ch, x) => {
      if (PAL[ch] === undefined) return;
      g.fillStyle = '#' + PAL[ch].toString(16).padStart(6, '0');
      g.fillRect((x + (n - W) / 2) * 4, (y + (n - H)) * 4, 4.2, 4.2);
    }));
    return c;
  }

  // Tile textures, painted at 16x16.
  function tex(size, draw, h = size) {
    const c = document.createElement('canvas'); c.width = size; c.height = h; draw(c.getContext('2d'), size, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter;
    return t;
  }
  const R = (g, c, ...a) => { g.fillStyle = c; g.fillRect(...a); };
  const tiles = {
    top: tex(16, g => { R(g, '#d9b9b4', 0, 0, 16, 16); R(g, '#fbe3d6', 0, 0, 16, 2); R(g, '#a37f88', 0, 14, 16, 2); R(g, '#a37f88', 15, 0, 1, 16); for (const x of [3, 7, 11]) for (const y of [5, 9]) R(g, '#7d5a69', x, y, 2, 2); }),
    dirt: tex(16, g => { R(g, '#4a1f35', 0, 0, 16, 16); R(g, '#371428', 0, 15, 16, 1); R(g, '#371428', 15, 0, 1, 16); R(g, '#7c3345', 2, 3, 6, 1); R(g, '#7c3345', 8, 3, 1, 6); R(g, '#c9553f', 8, 9, 2, 2); R(g, '#7c3345', 11, 12, 4, 1); }),
    hard: tex(16, g => { R(g, '#8a6a86', 0, 0, 16, 16); R(g, '#c3a2b4', 0, 0, 16, 2); R(g, '#c3a2b4', 0, 0, 2, 16); R(g, '#523b56', 0, 14, 16, 2); R(g, '#523b56', 14, 0, 2, 16); R(g, '#3a2741', 4, 5, 8, 1); R(g, '#3a2741', 4, 8, 8, 1); R(g, '#7dffcf', 4, 11, 1, 1); R(g, '#ff8a1f', 6, 11, 1, 1); }),
    brick: tex(16, g => { R(g, '#ffd9b0', 0, 0, 16, 16); const c = ['#b3263a', '#94182f']; for (let r = 0; r < 4; r++) for (let i = -1; i < 3; i++) R(g, c[(r + i + 2) % 2], i * 8 + (r % 2 ? 4 : 0), r * 4, 7, 3); }),
    alert: tex(16, g => { R(g, '#ffc928', 0, 0, 16, 16); R(g, '#fff0a8', 0, 0, 16, 1); R(g, '#fff0a8', 0, 0, 1, 16); R(g, '#b5600f', 0, 15, 16, 1); R(g, '#b5600f', 15, 0, 1, 16); for (const [x, y] of [[2, 2], [13, 2], [2, 13], [13, 13]]) R(g, '#b5600f', x, y, 1, 1); R(g, '#7a1420', 7, 3, 3, 7); R(g, '#7a1420', 7, 11, 3, 2); }),
    used: tex(16, g => { R(g, '#6d5160', 0, 0, 16, 16); R(g, '#8b6c7c', 0, 0, 16, 1); R(g, '#443040', 0, 15, 16, 1); R(g, '#443040', 15, 0, 1, 16); R(g, '#443040', 4, 8, 2, 2); R(g, '#443040', 6, 10, 2, 2); R(g, '#443040', 8, 8, 2, 2); R(g, '#443040', 10, 6, 2, 2); }),
    subTop: tex(16, g => { R(g, '#6fa9b8', 0, 0, 16, 16); R(g, '#c8f0ee', 0, 0, 16, 2); R(g, '#3f7386', 0, 14, 16, 2); R(g, '#3f7386', 15, 0, 1, 16); R(g, '#ffc928', 0, 6, 4, 4); R(g, '#1d4152', 4, 6, 4, 4); R(g, '#ffc928', 8, 6, 4, 4); R(g, '#1d4152', 12, 6, 3, 4); }),
    subDirt: tex(16, g => { R(g, '#173a4b', 0, 0, 16, 16); R(g, '#0f2a38', 0, 15, 16, 1); R(g, '#0f2a38', 15, 0, 1, 16); R(g, '#e8763c', 0, 4, 16, 1); R(g, '#2f8f94', 0, 7, 16, 1); R(g, '#d9b13c', 5, 7, 1, 9); R(g, '#0f2a38', 10, 10, 3, 3); }),
    subHard: tex(16, g => { R(g, '#4a8295', 0, 0, 16, 16); R(g, '#8cc4cd', 0, 0, 16, 2); R(g, '#8cc4cd', 0, 0, 2, 16); R(g, '#225063', 0, 14, 16, 2); R(g, '#225063', 14, 0, 2, 16); R(g, '#12303f', 4, 4, 8, 8); R(g, '#ffc928', 5, 6, 1, 1); R(g, '#7dffcf', 7, 6, 1, 1); R(g, '#ff8a1f', 9, 6, 1, 1); R(g, '#4a8295', 5, 9, 6, 1); }),
    cloudTop: tex(16, g => { R(g, '#ffffff', 0, 0, 16, 16); R(g, '#d6e8f7', 0, 12, 16, 4); R(g, '#ffffff', 1, 11, 6, 3); R(g, '#ffffff', 9, 11, 5, 2); }),
    cloudDirt: tex(16, g => { R(g, '#d6e8f7', 0, 0, 16, 16); R(g, '#b4d2ec', 0, 9, 16, 7); R(g, '#d6e8f7', 2, 8, 5, 4); R(g, '#d6e8f7', 10, 8, 4, 3); }),
    cloudHard: tex(16, g => { R(g, '#fdf6ff', 0, 0, 16, 16); R(g, '#cfd9f2', 0, 13, 16, 3); R(g, '#cfd9f2', 15, 0, 1, 16); R(g, '#8fb4e0', 4, 5, 8, 1); R(g, '#8fb4e0', 4, 8, 5, 1); R(g, '#ff7a5c', 11, 8, 1, 1); }),
    prodTop: tex(16, g => { R(g, '#6a5560', 0, 0, 16, 16); R(g, '#a98d92', 0, 0, 16, 2); R(g, '#2f222b', 0, 14, 16, 2); R(g, '#2f222b', 7, 2, 1, 12); R(g, '#2f222b', 15, 0, 1, 16); R(g, '#e8323c', 2, 7, 3, 1); }),
    prodDirt: tex(16, g => { R(g, '#2f2029', 0, 0, 16, 16); R(g, '#1b1118', 0, 7, 16, 1); R(g, '#1b1118', 0, 15, 16, 1); R(g, '#1b1118', 7, 0, 1, 7); R(g, '#1b1118', 15, 8, 1, 7); R(g, '#6b1e27', 3, 3, 2, 1); }),
    prodHard: tex(16, g => { R(g, '#54414c', 0, 0, 16, 16); R(g, '#8b717b', 0, 0, 16, 2); R(g, '#8b717b', 0, 0, 2, 16); R(g, '#241820', 0, 14, 16, 2); R(g, '#241820', 14, 0, 2, 16); R(g, '#e8323c', 5, 5, 6, 6); R(g, '#54414c', 6, 6, 4, 4); }),
    // irssi: the blue status bar is the floor, the scrollback is the dirt.
    winTop: tex(16, g => {
      R(g, '#c4c8ce', 0, 0, 16, 16); R(g, '#fff', 0, 0, 16, 2); R(g, '#fff', 0, 0, 2, 16);
      R(g, '#767988', 0, 14, 16, 2); R(g, '#767988', 14, 0, 2, 16); R(g, '#313451', 15, 0, 1, 16);
    }),
    winDirt: tex(16, g => { R(g, '#008484', 0, 0, 16, 16); R(g, '#006969', 0, 0, 16, 1); }),
    ircTop: tex(16, g => { R(g, '#1c1cc4', 0, 0, 16, 16); R(g, '#5c7cff', 0, 0, 16, 2); R(g, '#101080', 0, 14, 16, 2); R(g, '#55ffff', 1, 6, 1, 5); R(g, '#ffffff', 3, 7, 4, 3); R(g, '#ffffff', 8, 7, 3, 3); R(g, '#1c1cc4', 4, 8, 1, 1); R(g, '#1c1cc4', 9, 8, 1, 1); R(g, '#55ffff', 13, 6, 1, 5); }),
    ircDirt: tex(16, g => { R(g, '#07070f', 0, 0, 16, 16); R(g, '#3b3b55', 1, 3, 3, 1); R(g, '#1f8f8f', 5, 3, 3, 1); R(g, '#55556f', 9, 3, 6, 1); R(g, '#3b3b55', 1, 8, 3, 1); R(g, '#8f1f8f', 5, 8, 2, 1); R(g, '#55556f', 8, 8, 4, 1); R(g, '#3b3b55', 1, 13, 3, 1); R(g, '#1f8f1f', 5, 13, 9, 1); }),
    ircHard: tex(16, g => { R(g, '#b8b8c8', 0, 0, 16, 16); for (let y = 0; y < 16; y += 2) for (let x = y % 4 / 2; x < 16; x += 2) R(g, '#6c6c84', x, y, 1, 1); R(g, '#ffffff', 0, 0, 16, 1); R(g, '#ffffff', 0, 0, 1, 16); R(g, '#33334a', 0, 15, 16, 1); R(g, '#33334a', 15, 0, 1, 16); }),
    corpTop: tex(16, g => { R(g, '#5f7f8c', 0, 0, 16, 16); for (let i = 0; i < 40; i++) R(g, i % 2 ? '#56737f' : '#6b8c99', (i * 7) % 16, (i * 5) % 16, 1, 1); R(g, '#e9e2cf', 0, 0, 16, 2); R(g, '#33505c', 0, 14, 16, 2); }),
    corpDirt: tex(16, g => { R(g, '#4b4238', 0, 0, 16, 16); R(g, '#3a332b', 0, 15, 16, 1); R(g, '#3a332b', 15, 0, 1, 16); R(g, '#2a66d9', 0, 5, 16, 1); R(g, '#57c22d', 0, 7, 16, 1); R(g, '#d9c08a', 0, 9, 16, 1); }),
    corpHard: tex(16, g => { R(g, '#d8d0ba', 0, 0, 16, 16); R(g, '#f7f1e1', 0, 0, 16, 1); R(g, '#8f8672', 0, 15, 16, 1); R(g, '#8f8672', 15, 0, 1, 16); for (const y of [2, 9]) { R(g, '#b3a98f', 2, y, 12, 5); R(g, '#5b5444', 6, y + 2, 4, 1); } }),
    lava: tex(32, g => { R(g, '#ff5a1c', 0, 0, 32, 32); for (let i = 0; i < 26; i++) R(g, i % 3 ? '#ff8b2b' : '#ffd23f', (i * 13) % 32, (i * 7) % 32, 3 + i % 5, 1); for (let i = 0; i < 12; i++) R(g, '#c92a17', (i * 11) % 32, (i * 5 + 3) % 32, 4, 1); }),
  };
  const rack = (seed, [base, edge, slot] = ['#3d1229', '#571a35', '#270a1c']) => tex(32, (g, w, h) => {
    let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    R(g, base, 0, 0, w, h); R(g, edge, 0, 0, 2, h); R(g, edge, w - 2, 0, 2, h);
    for (let y = 2; y < h; y += 5) {
      R(g, slot, 3, y, w - 6, 4);
      for (let x = 5; x < w - 6; x += 3) if (rnd() > .62) R(g, ['#ff8a3c', '#ffd23f', '#7dffcf', '#ff3b4d'][rnd() * 4 | 0], x, y + 1, 1, 1);
    }
  }, 96);
  return { mesh, geo, icon, tex, tiles, rack, lit, glow, PAL };
})();
