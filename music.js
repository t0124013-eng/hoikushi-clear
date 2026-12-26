// 音楽パート：音の計算、五線譜と鍵盤の描画、音の再生、16ステップの解説とドリル

// ---------- 小道具 ----------
const R = (n) => Math.floor(Math.random() * n);
const pick = (a) => a[R(a.length)];
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = R(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ---------- 音の計算：音は {l:0〜6（ドレミファソラシ）, a:♯♭, o:オクターブ} ----------
const DO = ['ド', 'レ', 'ミ', 'ファ', 'ソ', 'ラ', 'シ'], EN = ['C', 'D', 'E', 'F', 'G', 'A', 'B'], HA = ['ハ', 'ニ', 'ホ', 'ヘ', 'ト', 'イ', 'ロ'];
const SEMI = [0, 2, 4, 5, 7, 9, 11];
const P = (s) => { const m = /^([A-G])([#b]?)(\d)$/.exec(s); return { l: EN.indexOf(m[1]), a: m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0, o: +m[3] }; };
const midi = (p) => 12 * (p.o + 1) + SEMI[p.l] + p.a;
const dia = (p) => p.l + 7 * p.o;
const acc = (a) => (a > 0 ? '♯' : a < 0 ? '♭' : '');
const doName = (p) => DO[p.l] + acc(p.a);
const enName = (p) => EN[p.l] + acc(p.a);
const haName = (p) => (p.a > 0 ? '嬰' : p.a < 0 ? '変' : '') + HA[p.l];
// 度数 deg・半音 semi だけ動かす（dir=-1で下へ）
const move = (p, deg, semi, dir = 1) => {
  const d = dia(p) + dir * (deg - 1), l = ((d % 7) + 7) % 7, o = Math.floor(d / 7);
  return { l, o, a: midi(p) + dir * semi - (12 * (o + 1) + SEMI[l]) };
};
const okAcc = (p) => Math.abs(p.a) <= 1;
const IV = [['短2度', 2, 1], ['長2度', 2, 2], ['短3度', 3, 3], ['長3度', 3, 4], ['完全4度', 4, 5], ['増4度', 4, 6], ['減5度', 5, 6], ['完全5度', 5, 7], ['短6度', 6, 8], ['長6度', 6, 9], ['短7度', 7, 10], ['長7度', 7, 11], ['完全8度', 8, 12]];
const ivOf = (n) => IV.find((x) => x[0] === n);
// コード：[表示, 読み, [度数, 半音]…]
const CH = {
  M: ['', 'メジャー（長三和音）', [1, 0], [3, 4], [5, 7]],
  m: ['m', 'マイナー（短三和音）', [1, 0], [3, 3], [5, 7]],
  7: ['7', 'セブンス（属七の和音）', [1, 0], [3, 4], [5, 7], [7, 10]],
  m7: ['m7', 'マイナーセブンス', [1, 0], [3, 3], [5, 7], [7, 10]],
  M7: ['M7', 'メジャーセブンス', [1, 0], [3, 4], [5, 7], [7, 11]],
  dim: ['dim', 'ディミニッシュ（減三和音）', [1, 0], [3, 3], [5, 6]],
  aug: ['aug', 'オーギュメント（増三和音）', [1, 0], [3, 4], [5, 8]]
};
const chord = (root, k) => CH[k].slice(2).map(([d, s]) => move(root, d, s));
const pcs = (ps) => ps.map((p) => midi(p) % 12).sort((a, b) => a - b).join();
const chName = (root, k) => enName(root) + CH[k][0];
// 調：五度圏の番号（♯の数が正、♭の数が負）
const MAJ = { '-5': '変ニ', '-4': '変イ', '-3': '変ホ', '-2': '変ロ', '-1': 'ヘ', 0: 'ハ', 1: 'ト', 2: 'ニ', 3: 'イ', 4: 'ホ', 5: 'ロ' };
const MIN = { '-5': '変ロ', '-4': 'ヘ', '-3': 'ハ', '-2': 'ト', '-1': 'ニ', 0: 'イ', 1: 'ホ', 2: 'ロ', 3: '嬰ヘ', 4: '嬰ハ', 5: '嬰ト' };
const sigText = (n) => (n === 0 ? '♯も♭もない' : (n > 0 ? '♯' : '♭') + 'が' + Math.abs(n) + 'つ');

// ---------- 五線譜 ----------
// spec: {clef:'g'|'f', key:0, time:[4,4], w, notes:[{p:音|[音…], d:拍数, r:休符, g:連桁の組, lab:下の文字, hi:強調, bar:小節線}]}
function staff(spec) {
  const f = spec.clef === 'f', base = f ? 18 : 30, y = (p) => 40 - (dia(p) - base) * 5;
  const g = (k, x, yy, c = '') => `<path class="${c}" transform="translate(${x.toFixed(1)} ${yy})" d="${GL[k]}"/>`;
  let x = 8, s = '';
  if (spec.clef !== 0) { s += f ? g('f', x, 10) : g('g', x, 30); x += 36; }
  const kn = spec.key || 0, pos = kn > 0 ? [38, 35, 39, 36, 33, 37, 34] : [34, 37, 33, 36, 32, 35, 31];
  for (let i = 0; i < Math.abs(kn); i++) { s += g(kn > 0 ? 's' : 'fl', x, 40 - (pos[i] - (f ? 14 : 0) - base) * 5, 'hi'); x += 11; }
  if (kn) x += 6;
  if (spec.time) { s += g('t' + spec.time[0], x, 10) + g('t' + spec.time[1], x, 30); x += 28; }
  x += 6;
  const N = spec.notes || [], beams = {};
  const gap = spec.gap || 40;
  let top = -18, bot = 60;
  for (const n of N) {
    if (n.bar) { s += `<path class="ln" d="M${x} 0V40"/>`; x += 14; continue; }
    const c = n.hi ? 'hi' : '', dot = [3, 1.5, .75].includes(n.d), bd = dot ? n.d / 1.5 : n.d;
    if (n.r) {
      s += bd === 4 ? g('r1', x, 10, c) : bd === 2 ? g('r2', x, 20, c) : g(bd === 1 ? 'r4' : bd === .5 ? 'r8' : 'r16', x, 20, c);
      if (dot) s += g('dot', x + 14, 15, c);
    } else {
      const ps = [].concat(n.p), ys = ps.map(y), hi = Math.min(...ys), lo = Math.max(...ys);
      if (ps.some((p) => p.a && !n.plain)) x += 11;
      ps.forEach((p, i) => {
        if (p.a && !n.plain) s += g(p.a > 0 ? 's' : 'fl', x - 13, ys[i], c);
        for (let l = 50; l <= ys[i]; l += 10) s += `<path class="ln" d="M${x - 5} ${l}h${bd === 4 ? 27 : 22}"/>`;
        for (let l = -10; l >= ys[i]; l -= 10) s += `<path class="ln" d="M${x - 5} ${l}h${bd === 4 ? 27 : 22}"/>`;
        s += g(bd === 4 ? 'w' : bd === 2 ? 'h' : 'b', x, ys[i], c);
        if (dot) s += g('dot', x + 16, ys[i] % 10 ? ys[i] : ys[i] - 5, c);
      });
      if (bd < 4) {
        const up = n.g || (hi + lo) / 2 >= 20, sx = up ? x + 11.2 : x + .7;
        const end = n.g ? Math.min(hi - 30, -4) : up ? hi - 35 : lo + 35;
        s += `<path class="stem ${c}" d="M${sx} ${up ? lo - 2 : hi + 2}V${end}"/>`;
        top = Math.min(top, end - 6); bot = Math.max(bot, end + 6);
        if (n.g) (beams[n.g] = beams[n.g] || []).push(sx);
        else if (bd < 1) s += up ? g(bd === .5 ? 'u8' : 'u16', sx - .5, end, c) : `<g transform="translate(${sx - .5} ${end}) scale(1 -1)"><path class="${c}" d="${GL[bd === .5 ? 'u8' : 'u16']}"/></g>`;
        if (n.g) n.end = end;
      }
      top = Math.min(top, hi - 12); bot = Math.max(bot, lo + 12);
    }
    n.x = x; x += (n.d >= 2 ? gap * 1.15 : gap) + (n.d === .25 ? -8 : 0);
  }
  for (const k in beams) s += `<path class="beam" d="M${beams[k][0] - .6} -4H${beams[k].at(-1) + .6}V1H${beams[k][0] - .6}Z"/>`;
  const labs = N.filter((n) => n.lab);
  if (labs.length) { bot += 20; for (const n of labs) s += `<text class="${n.hi ? 'hi' : ''}" x="${n.x + 6}" y="${bot - 3}" text-anchor="middle">${n.lab}</text>`; }
  const w = Math.max(x, spec.w || 150);
  return `<svg class="staff" role="img" aria-label="${spec.alt || '五線譜'}" viewBox="0 ${top} ${w} ${bot - top}" style="width:${Math.round(w * 1.75)}px"><path class="ln" d="M0 0H${w}M0 10H${w}M0 20H${w}M0 30H${w}M0 40H${w}M.5 0V40M${w - .5} 0V40"/>${s}</svg>`;
}

// ---------- 鍵盤 ----------
// {from,to:MIDI番号, hi:[強調], lab:{番号:文字}, tap:押して答える}
const isBlack = (m) => [1, 3, 6, 8, 10].includes(m % 12);
function keyboard({ from = 60, to = 76, hi = [], lab = {}, tap = false } = {}) {
  let x = 0, wh = '', bl = '';
  for (let m = from; m <= to; m++) {
    const c = (hi.includes(m) ? ' on' : ''), t = lab[m] ? `<text x="${isBlack(m) ? x : x + 15}" y="${isBlack(m) ? 52 : 92}" text-anchor="middle">${lab[m]}</text>` : '';
    const at = `data-m="${m}"` + (tap ? ` tabindex="0" role="button" aria-label="鍵盤${m - from + 1}番目"` : '');
    if (isBlack(m)) bl += `<g class="k bk${c}" ${at}><rect x="${x - 9}" y="0" width="18" height="62" rx="2"/>${t}</g>`;
    else { wh += `<g class="k wk${c}" ${at}><rect x="${x + .5}" y=".5" width="29" height="101" rx="3"/>${t}${m === 60 && !lab[60] ? `<circle cx="${x + 15}" cy="90" r="3.5"/>` : ''}</g>`; x += 30; }
  }
  return `<svg class="kb${tap ? ' tap' : ''}" ${tap ? 'role="group" aria-label="鍵盤。押して答えます"' : 'role="img" aria-label="鍵盤の図"'} viewBox="0 0 ${x} 102" style="max-width:${Math.round(x * 1.5)}px">${wh}${bl}</svg>`;
}
const kbFor = (ms, o = {}) => { // 強調する音が入る範囲の鍵盤
  let a = Math.min(60, ...ms), b = Math.max(76, ...ms);
  while (a % 12 !== 0 && a % 12 !== 5) a--;
  while (b % 12 !== 4 && b % 12 !== 11) b++;
  return keyboard({ from: a, to: b, ...o, hi: o.hi || ms });
};

// ---------- 音を鳴らす ----------
let AC;
function play(seq, step = .5) { // seq: [音|[音…]|{m,d}]
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    AC.resume();
    let t = AC.currentTime + .05;
    for (const s of seq) {
      const d = (s && s.d ? s.d : 1) * step, ms = s && s.m !== undefined ? [].concat(s.m) : [].concat(s);
      for (const m of ms) if (m) for (const [h, v] of [[1, .22], [2, .07], [3, .025]]) {
        const o = AC.createOscillator(), g = AC.createGain();
        o.type = h === 1 ? 'triangle' : 'sine'; o.frequency.value = 440 * 2 ** ((m - 69) / 12) * h;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v / Math.sqrt(ms.length), t + .012);
        g.gain.exponentialRampToValueAtTime(.0008, t + Math.max(.35, d * 1.25));
        o.connect(g).connect(AC.destination); o.start(t); o.stop(t + Math.max(.4, d * 1.3));
      }
      t += d;
    }
  } catch (e) { /* 音が出せない環境では図だけで進める */ }
}

// ---------- 問題の部品 ----------
const S0 = '音楽';
const mc = (q, ans, pool, e, x = {}) => {
  const ch = [ans];
  for (const c of shuffle(pool)) if (ch.length < 4 && !ch.includes(c)) ch.push(c);
  return { type: 'mc', s: S0, q, a: ans, ch: x.keep ? ch.sort((a, b) => pool.indexOf(a) - pool.indexOf(b)) : shuffle(ch), e, ...x };
};
const keyQ = (q, m, e, x = {}) => ({ type: 'key', s: S0, q, a: m, e, ...x });
const T = (s) => s.split(' ').map(P);
const TRE1 = T('C4 D4 E4 F4 G4'), TRE2 = T('C4 D4 E4 F4 G4 A4 B4 C5 D5 E5 F5 G5'), TRE3 = T('A3 B3 C4 D4 E4 F4 G4 A4 B4 C5 D5 E5 F5 G5 A5'), BAS = T('E2 F2 G2 A2 B2 C3 D3 E3 F3 G3 A3 B3 C4');
const where = (p, f) => { // 五線の位置の説明
  const n = dia(p) - (f ? 18 : 30);
  if (n === -2) return '五線の下に短い線を1本足した位置';
  if (n === -1) return '第1線（一番下の線）のすぐ下';
  if (n === 9) return '第5線（一番上の線）のすぐ上';
  if (n === 10) return '五線の上に短い線を1本足した位置';
  if (n < -2 || n > 10) return '五線の外に短い線を足した位置';
  return n % 2 ? `第${(n + 1) / 2}間` : `第${n / 2 + 1}線`;
};
const readQ = (set, f) => () => {
  const p = pick(set), fig = staff({ clef: f ? 'f' : 'g', w: 130, notes: [{ p, d: 4, hi: 1 }] }), pl = [midi(p)], e = `${where(p, f)}は「${DO[p.l]}」です。`;
  if (set !== TRE3 && R(3) === 0) return keyQ('この音の鍵盤を押してください', midi(p), e, { fig, play: pl, from: f ? 40 : 60, to: f ? 60 : set === TRE1 ? 72 : 79, note: '点のついた鍵盤が、まん中のドです' });
  return mc('この音は何ですか', DO[p.l], DO, e, { fig, play: pl });
};
const DUR = [['全音符', 4], ['付点2分音符', 3], ['2分音符', 2], ['付点4分音符', 1.5], ['4分音符', 1], ['付点8分音符', .75], ['8分音符', .5], ['16分音符', .25]];
const REST = [['全休符', 4], ['2分休符', 2], ['4分休符', 1], ['8分休符', .5], ['16分休符', .25]];
const beats = (d) => ({ .25: '4分の1拍', .5: '半拍', .75: '4分の3拍', 1.5: '1拍半' }[d] || d + '拍');
const B4 = P('B4'), dn = (d) => ({ p: B4, d });
const RH = { // 1拍ぶん・2拍ぶんのリズムの部品
  1: [[{ d: 1 }], [{ d: .5, g: 1 }, { d: .5, g: 1 }], [{ d: 1, r: 1 }]], 2: [[{ d: 2 }], [{ d: 1.5 }, { d: .5 }]]
};
let gid = 0;
const piece = (n) => { const k = ++gid; return pick(RH[n]).map((x) => ({ p: B4, ...x, ...(x.g ? { g: 'b' + k } : {}) })); };
const fill = (n) => { const o = []; while (n > 0) { const k = n >= 2 && R(3) === 0 ? 2 : 1; o.push(...piece(k)); n -= k; } return o; };
const rootPool = (a) => a.map((s) => P(s));
const R1 = 'C4 D4 E4 F4 G4 A4'.split(' '), R2 = 'C4 D4 Eb4 E4 F4 G4 A4 Bb4 B4'.split(' ');
const names = (ps) => ps.map(doName).join('・');
const chordQ = (kinds, roots) => () => {
  let r, k, ps;
  do { r = P(pick(roots)); k = pick(kinds); ps = chord(r, k); } while (!ps.every(okAcc));
  const nm = chName(r, k), e = `${nm} は「${names(ps)}」。${CH[k][1]}です。`, pl = [ps.map(midi)];
  const same = (q) => pcs(q) === pcs(ps);
  const near = kinds.map((x) => [r, x]).concat(roots.map((x) => [P(x), k])).filter(([a, b]) => !same(chord(a, b))).map(([a, b]) => chName(a, b));
  if (R(2)) return mc('鍵盤で押さえているコードは', nm, near, e, { fig: kbFor(ps.map(midi)), play: pl });
  const other = [];
  for (const x of shuffle(Object.keys(CH))) for (const rr of [r, P(pick(roots))]) { const q = chord(rr, x); if (q.length === ps.length && q.every(okAcc) && !same(q)) other.push(names(q)); }
  for (const rr of roots) { const q = chord(P(rr), k); if (q.every(okAcc) && !same(q)) other.push(names(q)); }
  return mc(`コード ${nm} の音の組み合わせは`, names(ps), other, e, { fig2: () => kbFor(ps.map(midi)), play: pl });
};
const signQ = () => {
  const n = pick([-4, -3, -2, -1, 1, 2, 3, 4]), pool = Object.values(MAJ).map((x) => x + '長調');
  return mc('この調号の長調は', MAJ[n] + '長調', pool, n > 0 ? `一番右の♯の音の、半音上が主音です。${sigText(n)}なら${MAJ[n]}長調です。` : n === -1 ? '♭が1つならヘ長調。これだけは覚えます。' : `右から2番目の♭の音が主音です。${sigText(n)}なら${MAJ[n]}長調です。`, { fig: staff({ clef: 'g', key: n, w: 130 }) });
};
const TR = ['短2度', '長2度', '短3度', '長3度', '完全4度', '完全5度'];
const transKey = () => {
  for (;;) {
    const n = pick([-3, -2, -1, 0, 1, 2, 3, 4]), v = ivOf(pick(TR)), dir = pick([1, -1]);
    const tonic = rootOfKey(n), to = move(tonic, v[1], v[2], dir), k = Object.keys(MAJ).find((x) => { const t = rootOfKey(+x); return t.l === to.l && t.a === to.a; });
    if (k === undefined) continue;
    return mc(`${MAJ[n]}長調の曲を、${v[0]}${dir > 0 ? '上' : '下'}に移調すると何調になりますか`, MAJ[k] + '長調', Object.values(MAJ).map((x) => x + '長調'), `主音の${doName(tonic)}を${v[0]}${dir > 0 ? '上' : '下'}に動かすと${doName(to)}。${MAJ[k]}長調になります。`, { play: [midi(tonic), midi(to)] });
  }
};
const rootOfKey = (n) => { const s = MAJ[n], a = s[0] === '変' ? -1 : 0; return { l: HA.indexOf(s.at(-1)), a, o: 4 }; };
const transNote = () => {
  let p, v, dir, to;
  do { p = pick(T('C4 D4 E4 F4 G4 A4 B4 C5 F#4 Bb4 Eb4')); v = ivOf(pick(TR)); dir = pick([1, -1]); to = move(p, v[1], v[2], dir); } while (!okAcc(to) || midi(to) < 57 || midi(to) > 79);
  const lab = `${v[0]}${dir > 0 ? '上' : '下'}`, e = `${v[0]}は半音${v[2]}個ぶん。${doName(p)}から${dir > 0 ? '右' : '左'}へ${v[2]}個進むと${doName(to)}です。`, fig = staff({ clef: 'g', w: 130, notes: [{ p, d: 4, hi: 1 }] }), pl = [midi(p), midi(to)];
  if (R(2)) return keyQ(`この音を${lab}に移調した音の鍵盤を押してください`, midi(to), e, { fig, play: pl, from: 57, to: 79, note: '点のついた鍵盤が、まん中のドです' });
  const pool = []; for (const x of IV) for (const d of [1, -1]) { const t = move(p, x[1], x[2], d); if (okAcc(t) && midi(t) % 12 !== midi(to) % 12) pool.push(doName(t)); }
  return mc(`この音を${lab}に移調すると`, doName(to), pool, e, { fig, play: pl });
};
const transChord = () => {
  let r, v, dir, to, k;
  do { r = P(pick(R2)); k = pick(['M', 'm', '7', 'm7']); v = ivOf(pick(TR)); dir = pick([1, -1]); to = move(r, v[1], v[2], dir); } while (!okAcc(to));
  const pool = []; for (const x of IV) for (const d of [1, -1]) { const t = move(r, x[1], x[2], d); if (okAcc(t) && midi(t) % 12 !== midi(to) % 12) pool.push(chName(t, k)); }
  return mc(`コード ${chName(r, k)} を、${v[0]}${dir > 0 ? '上' : '下'}に移調すると`, chName(to, k), pool, `動かすのは根音だけ。${doName(r)}を${v[0]}${dir > 0 ? '上' : '下'}へ動かして${doName(to)}。「${CH[k][0] || 'メジャー'}」の部分は変わりません。`, { play: [chord(r, k).map(midi), chord(to, k).map(midi)] });
};
const accomp = () => {
  const n = pick([0, 0, 1, -1]), t = rootOfKey(n), sc = [[1, 0], [2, 2], [3, 4], [4, 5], [5, 7], [6, 9], [7, 11]].map(([d, s]) => move(t, d, s));
  const C = [['Ⅰ', [0, 2, 4], chName(sc[0], 'M')], ['Ⅳ', [3, 5, 0], chName(sc[3], 'M')], ['Ⅴ7', [4, 6, 1, 3], chName(sc[4], '7')]];
  for (;;) {
    const w = pick(C), len = pick([3, 4]), ns = Array.from({ length: len }, () => pick(w[1]));
    if (new Set(ns).size < 2 || C.filter((c) => ns.every((i) => c[1].includes(i))).length !== 1) continue;
    const ps = ns.map((i) => sc[i]);
    return mc(`${MAJ[n]}長調の曲です。この小節に合うコードは`, w[2], C.map((c) => c[2]), `小節の音は${[...new Set(ps.map(doName))].join('・')}。すべて${w[2]}（${w[0]}の和音：${names(w[1].map((i) => sc[i]))}）に入っています。`, {
      keep: 1, fig: staff({ clef: 'g', key: n, time: [len, 4], notes: ps.map((p) => ({ p, d: 1, plain: 1 })) }), play: ps.map(midi)
    });
  }
};

// ---------- 16ステップ ----------
const wl = (a, b, f = DO) => { const o = {}; for (let m = a; m <= b; m++) if (!isBlack(m)) o[m] = f[SEMI.indexOf(m % 12)]; return o; };
const many = (list, o = {}) => staff({ clef: 'g', ...o, notes: list.map((p) => ({ p, d: 4, lab: o.lab === 0 ? '' : doName(p) })) });
const row = (names, d = 4, o = {}) => staff({ clef: 'g', ...o, notes: T(names).map((p) => ({ p, d, lab: doName(p) })) });
const STEPS = [
  { id: 'm1', n: '鍵盤でドを見つける', sub: '黒鍵2つの左がド', cards: [
    ['黒い鍵盤は「2つ」と「3つ」の組', '鍵盤は同じ並びのくり返しです。黒い鍵盤が2つ並んだところと、3つ並んだところを見分けるのが最初の一歩です。', () => keyboard({ from: 60, to: 83, hi: [61, 63, 73, 75] })],
    ['2つ組のすぐ左が「ド」', '2つ組の左どなりの白い鍵盤が、いつもドです。図にはドが2つあります。', () => keyboard({ from: 60, to: 83, hi: [60, 72], lab: { 60: 'ド', 72: 'ド' } }), [60, 72]],
    ['ドから右へ、ドレミファソラシ', '白い鍵盤は右へ進むほど高い音です。シの次は、またドに戻ります。', () => keyboard({ from: 60, to: 83, lab: wl(60, 83) }), [60, 62, 64, 65, 67, 69, 71, 72]],
    ['もう一つの目印は「ファ」', '黒鍵3つ組のすぐ左がファです。ドとファを目印にすると、ほかの音も早く見つかります。', () => keyboard({ from: 60, to: 83, hi: [65, 77], lab: { 60: 'ド', 65: 'ファ', 72: 'ド', 77: 'ファ' } }), [60, 65]]
  ], gen: () => { const i = R(7), m = 60 + SEMI[i] + 12 * R(2), e = i < 3 ? `黒鍵2つ組のまわりは、左からド・レ・ミ。ここは${DO[i]}です。` : `黒鍵3つ組のまわりは、左からファ・ソ・ラ・シ。ここは${DO[i]}です。`; return R(2) ? mc('色のついた鍵盤は何の音ですか', DO[i], DO, e, { fig: keyboard({ from: 60, to: 83, hi: [m] }), play: [m] }) : keyQ(`「${DO[i]}」の鍵盤を押してください`, m, e, { any: 1, from: 60, to: 83, play: [m], note: 'どちらのオクターブでも正解です' }); } },
  { id: 'm2', n: '五線とト音記号：ドからソ', sub: '線と間に音を置く', cards: [
    ['楽譜は5本の線', '線は下から第1線〜第5線と数えます。線と線のあいだは「間（かん）」で、下から第1間〜第4間です。上にある音ほど高い音です。', () => staff({ clef: 'g', w: 170 })],
    ['ト音記号は「ソの場所」の印', '左端の記号がト音記号です。うずまきの中心が第2線にかかっていて、そこがソ（日本語名でト）だと教えています。', () => row('G4', 4, { w: 150 }), [67]],
    ['ドは、線を1本足した場所', 'まん中のドは、五線の下に短い線を足して書きます。串だんごのような形が目印です。', () => row('C4', 4, { w: 150 }), [60]],
    ['線、間、線、間と上がる', 'ドから順に、線と間を交互に上がっていきます。隣の場所へ移ると、音も隣に移ります。', () => row('C4 D4 E4 F4 G4'), [60, 62, 64, 65, 67]]
  ], gen: readQ(TRE1) },
  { id: 'm3', n: 'ト音記号：高いソまで', sub: '目印の音から数える', cards: [
    ['ソから上へ続ける', '第2線のソから、ラ（第2間）、シ（第3線）、ド（第3間）と上がります。', () => row('G4 A4 B4 C5'), [67, 69, 71, 72]],
    ['覚える目印は3つ', '下のド、第2線のソ、第3間の高いド。この3つを覚えて、近い目印から数えます。', () => row('C4 G4 C5'), [60, 67, 72]],
    ['第4線から上', 'レ（第4線）、ミ（第4間）、ファ（第5線）、ソ（五線のすぐ上）です。', () => row('D5 E5 F5 G5'), [74, 76, 77, 79]],
    ['線の音、間の音', '線の上は下からミ・ソ・シ・レ・ファ。間は下からファ・ラ・ド・ミです。', () => row('E4 G4 B4 D5 F5', 4, { gap: 34 })]
  ], gen: readQ(TRE2) },
  { id: 'm4', n: 'ヘ音記号', sub: '左手の低い音', cards: [
    ['ヘ音記号は「ファの場所」の印', '低い音を書くときに使います。2つの点にはさまれた第4線がファ（日本語名でヘ）です。', () => row('F3', 4, { clef: 'f', w: 150 }), [53]],
    ['まん中のドは、上に線を1本', 'ト音記号では下に、ヘ音記号では上に線を足した場所が、同じまん中のドです。', () => row('C4', 4, { clef: 'f', w: 150 }), [60]],
    ['目印は「ド・ファ・ド」', '第2間のド、第4線のファ、上に線を足したドを目印にします。', () => row('C3 F3 C4', 4, { clef: 'f' }), [48, 53, 60]],
    ['ト音記号の読みと、2つずれる', '同じ場所でも、ヘ音記号ではト音記号で読んだ名前の2つ上の音名になります。第1線は、ト音記号でミ、ヘ音記号でソです。', () => row('G2 B2 D3 F3 A3', 4, { clef: 'f', gap: 34 }), [43, 47, 50, 53, 57]]
  ], gen: readQ(BAS, 1) },
  { id: 'm5', n: '音符と休符の長さ', sub: '4分音符を1拍と数える', cards: [
    ['4分音符が「1拍」', '黒い玉に棒が4分音符。手をたたく1回ぶんと考えます。白い玉に棒は2分音符で2拍、棒のない白い玉は全音符で4拍です。', () => staff({ clef: 'g', notes: [{ ...dn(4), lab: '4拍' }, { ...dn(2), lab: '2拍' }, { ...dn(1), lab: '1拍' }] }), [{ m: 71, d: 4 }, { m: 71, d: 2 }, { m: 71, d: 1 }]],
    ['旗がつくと半分になる', '旗1本の8分音符は半拍、旗2本の16分音符は4分の1拍です。8分音符が並ぶと、旗は横につながります。', () => staff({ clef: 'g', notes: [{ ...dn(.5), lab: '半拍' }, { ...dn(.25), lab: '1/4拍' }, { p: B4, d: .5, g: 'x' }, { p: B4, d: .5, g: 'x', lab: '1拍' }] })],
    ['右の点は「半分を足す」', '付点がつくと、もとの長さの半分が加わります。付点4分音符は1拍＋半拍で1拍半、付点2分音符は2拍＋1拍で3拍です。', () => staff({ clef: 'g', notes: [{ ...dn(3), lab: '3拍' }, { ...dn(1.5), lab: '1拍半' }, { ...dn(.75), lab: '3/4拍' }] })],
    ['休符は「音を出さない長さ」', '全休符は線からぶら下がり、2分休符は線の上に乗ります。長さの名前は音符と同じです。', () => staff({ clef: 'g', gap: 48, notes: [{ d: 4, r: 1, lab: '全' }, { d: 2, r: 1, lab: '2分' }, { d: 1, r: 1, lab: '4分' }, { d: .5, r: 1, lab: '8分' }, { d: .25, r: 1, lab: '16分' }] })]
  ], gen: () => {
    const k = R(4);
    if (k === 0) { const [n, d] = pick(REST); return mc('この休符の名前は', n, REST.map((x) => x[0]), `${n}で、${beats(d)}ぶん休みます。`, { fig: staff({ clef: 'g', w: 130, notes: [{ d, r: 1, hi: 1 }] }) }); }
    const [n, d] = pick(DUR), fig = staff({ clef: 'g', w: 130, notes: [{ ...dn(d), hi: 1 }] });
    if (k === 1) return mc('この音符の名前は', n, DUR.map((x) => x[0]), `${n}で、${beats(d)}です。`, { fig });
    if (k === 2) return mc('4分音符を1拍とすると、この音符は何拍ですか', beats(d), DUR.map((x) => beats(x[1])), `${n}で、${beats(d)}です。`, { fig });
    let ns, s; do { ns = [pick(DUR), pick(DUR)]; s = ns[0][1] + ns[1][1]; } while (s % .5 || s > 6);
    const f = (v) => (v % 1 ? Math.floor(v) + '拍半' : v + '拍').replace(/^0拍半/, '半拍');
    return mc('2つの音符を合わせると何拍ですか（4分音符を1拍とします）', f(s), [f(s + 1), f(s + .5), f(s + 1.5), f(Math.max(.5, s - .5)), f(s + 2)], `${ns.map((x) => `${x[0]}が${beats(x[1])}`).join('、')}。合わせて${f(s)}です。`, { fig: staff({ clef: 'g', w: 160, notes: ns.map((x) => dn(x[1])) }) });
  } },
  { id: 'm6', n: '拍子と小節', sub: '1小節に何拍入るか', cards: [
    ['上の数字は拍の数、下は基準の音符', '4分の3拍子は「4分音符が1小節に3つ入る」という意味です。縦の線で区切られた1つぶんを小節と呼びます。', () => staff({ clef: 'g', time: [3, 4], notes: [dn(1), dn(1), dn(1), { bar: 1 }, dn(2), dn(1)] }), [{ m: 72, d: 1 }, { m: 67, d: 1 }, { m: 67, d: 1 }]],
    ['拍子は「合計の長さ」で決まる', '音符の数ではなく、長さの合計で数えます。2分音符1つと4分音符2つなら、2＋1＋1で4拍です。', () => staff({ clef: 'g', time: [4, 4], notes: [{ ...dn(2), lab: '2' }, { ...dn(1), lab: '1' }, { ...dn(1), lab: '1' }] })],
    ['8分の6拍子', '8分音符が6つ入ります。3つずつまとまるので、大きく2つに揺れて感じる拍子です。', () => staff({ clef: 'g', time: [6, 8], gap: 26, notes: [1, 1, 1, 2, 2, 2].map((g) => ({ p: B4, d: .5, g })) }), [{ m: 72, d: 1 }, { m: 67, d: 1 }, { m: 67, d: 1 }, { m: 72, d: 1 }, { m: 67, d: 1 }, { m: 67, d: 1 }].map((x) => ({ ...x, d: .5 }))],
    ['拍には強い・弱いがある', '2拍子は強・弱、3拍子は強・弱・弱、4拍子は強・弱・中強・弱です。どの拍子も、1拍目が最も強くなります。', () => staff({ clef: 'g', time: [4, 4], notes: ['強', '弱', '中強', '弱'].map((lab) => ({ ...dn(1), lab })) }), [{ m: 72, d: 1 }, { m: 65, d: 1 }, { m: 69, d: 1 }, { m: 65, d: 1 }]]
  ], gen: () => {
    const all = ['4分の2拍子', '4分の3拍子', '4分の4拍子', '8分の6拍子'];
    if (R(3)) {
      if (R(5) === 0) return mc('この小節は何拍子ですか', '8分の6拍子', all, '8分音符が3つずつ、2組あります。8分の6拍子です。', { fig: staff({ clef: 'g', gap: 26, notes: [1, 1, 1, 2, 2, 2].map((g) => ({ p: B4, d: .5, g })) }), keep: 1 });
      const n = pick([2, 3, 4]), ns = fill(n);
      return mc('この小節は何拍子ですか（4分音符を1拍とします）', `4分の${n}拍子`, all.slice(0, 3), `長さを足すと${n}拍。4分の${n}拍子です。`, { fig: staff({ clef: 'g', notes: ns }), keep: 1 });
    }
    const n = pick([3, 4]), miss = pick(DUR.filter((x) => [2, 1, 1.5, .5].includes(x[1]))), rest = n - miss[1], ns = rest % 1 ? [...fill(Math.floor(rest)), dn(.5)] : fill(rest);
    return mc(`4分の${n}拍子の小節です。あと1つ、どの音符を足すとちょうどになりますか`, miss[0], ['2分音符', '付点4分音符', '4分音符', '8分音符'], `今の合計は${rest % 1 ? Math.floor(rest) + '拍半' : rest + '拍'}。あと${beats(miss[1])}なので${miss[0]}です。`, { fig: staff({ clef: 'g', time: [n, 4], notes: ns }) });
  } },
  { id: 'm7', n: 'シャープ・フラットと半音', sub: '黒い鍵盤の読み方', cards: [
    ['隣の鍵盤までが「半音」', '白・黒を区別せず、すぐ隣の鍵盤までの距離が半音です。半音2つぶんが全音です。', () => keyboard({ from: 60, to: 71, hi: [60, 61], lab: { 60: 'ド', 61: '♯' } }), [60, 61]],
    ['♯は半音上げる', 'シャープがつくと、右隣の鍵盤に動きます。ドの♯は、ドのすぐ右の黒鍵です。', () => row('C4 C#4'), [60, 61]],
    ['♭は半音下げる、♮はもとに戻す', 'フラットがつくと左隣の鍵盤に動きます。ナチュラル（♮）は、♯や♭を取り消す記号です。', () => row('E4 Eb4'), [64, 63]],
    ['ミとファ、シとドの間には黒鍵がない', 'この2か所は、白鍵どうしでも半音です。音程やコードの問題で一番まちがえやすいところです。', () => keyboard({ from: 60, to: 72, hi: [64, 65, 71, 72], lab: { 64: 'ミ', 65: 'ファ', 71: 'シ', 72: 'ド' } }), [64, 65, 71, 72]],
    ['同じ鍵盤に名前が2つ', 'ドの♯とレの♭は、同じ黒鍵です。楽譜の事情で書き分けています。', () => row('C#4 Db4'), [61]]
  ], gen: () => {
    const k = R(3);
    if (k === 0) { const p = pick(T('C#4 D#4 F#4 G#4 A#4 Db4 Eb4 Gb4 Ab4 Bb4 E#4 Fb4')); return keyQ(`「${doName(p)}」の鍵盤を押してください`, midi(p), `${DO[p.l]}から半音${p.a > 0 ? '上げて右' : '下げて左'}隣の鍵盤です。`, { from: 60, to: 76, any: 1, play: [midi(p)] }); }
    if (k === 1) { const m = 60 + R(12), w = pick([1, 2]); return mc('2つの鍵盤の距離は', w === 1 ? '半音' : '全音', ['半音', '全音', '全音と半音'], w === 1 ? 'すぐ隣の鍵盤なので半音です。' : '間に鍵盤が1つはさまるので、半音2つぶんの全音です。', { fig: keyboard({ from: 60, to: 76, hi: [m, m + w] }), play: [m, m + w], keep: 1 }); }
    const p = pick(T('C#4 D#4 F#4 G#4 A#4')), q = move(p, 2, 0); return mc(`「${doName(p)}」と同じ鍵盤の音は`, doName(q), ['レ♭', 'ミ♭', 'ソ♭', 'ラ♭', 'シ♭', 'ファ♭'], `${DO[p.l]}の右隣の黒鍵は、${DO[q.l]}の左隣の黒鍵でもあります。`, { fig2: () => keyboard({ from: 60, to: 76, hi: [midi(p)] }), play: [midi(p)] });
  } },
  { id: 'm8', n: 'ハニホヘトイロとCDEFGAB', sub: '音の名前は3通り', cards: [
    ['日本語は「ハニホヘトイロ」', '調の名前（ハ長調など）に使います。ド＝ハ、レ＝ニ、ミ＝ホ、ファ＝ヘ、ソ＝ト、ラ＝イ、シ＝ロです。', () => keyboard({ from: 60, to: 71, lab: wl(60, 71, HA) })],
    ['英語は「CDEFGAB」', 'コードの名前に使います。ドがC。ラがAで始まる並びです。', () => keyboard({ from: 60, to: 71, lab: wl(60, 71, EN) })],
    ['♯は「嬰（えい）」、♭は「変（へん）」', 'ドの♯は嬰ハ、ミの♭は変ホ、と前につけます。英語ではC♯、E♭と後ろにつけます。', () => row('C#4 Eb4')]
  ], gen: () => { const p = { l: R(7), a: pick([0, 0, 1, -1]), o: 4 }, f = shuffle([['ドレミ', doName], ['日本語の音名', haName], ['英語の音名', enName]]), pool = [0, 1, 2, 3, 4, 5, 6].map((l) => f[1][1]({ l, a: p.a, o: 4 })); return mc(`${f[0][0]}の「${f[0][1](p)}」を、${f[1][0]}で表すと`, f[1][1](p), pool, `${doName(p)}＝${haName(p)}＝${enName(p)} です。`, { play: [midi(p)] }); } },
  { id: 'm9', n: '音程（2つの音の距離）', sub: '度数と、長・短・完全', cards: [
    ['同じ音を1度と数える', '音程は、両端の音を含めて数えます。ドからミは、ド・レ・ミで3度です。', () => row('C4 E4'), [60, 64]],
    ['同じ3度でも、広さが2種類', 'ド〜ミは半音4つぶんで長3度。レ〜ファは半音3つぶんで短3度。度数を数えたあと、半音の数で決めます。', () => row('D4 F4'), [60, 64, 0, 62, 65]],
    ['2・3・6・7度は「長・短」', '半音の数は、短2＝1、長2＝2、短3＝3、長3＝4、短6＝8、長6＝9、短7＝10、長7＝11です。', () => keyboard({ from: 60, to: 72, hi: [60, 63, 64], lab: { 60: '0', 61: '1', 62: '2', 63: '3', 64: '4', 65: '5', 66: '6', 67: '7', 68: '8', 69: '9', 70: '10', 71: '11', 72: '12' } })],
    ['1・4・5・8度は「完全」', '完全4度＝半音5つ、完全5度＝7つ、完全8度＝12。完全より半音広いと「増」、半音狭いと「減」です。', () => row('C4 F4 G4 C5'), [60, 65, 0, 60, 67, 0, 60, 72]]
  ], gen: () => { let p, v, q; do { p = pick(T('C4 D4 E4 F4 G4 A4 B4 Eb4 F#4 Bb4')); v = pick(IV); q = move(p, v[1], v[2]); } while (!okAcc(q) || midi(q) > 80 || (['増4度', '減5度'].includes(v[0]) && R(2))); const near = IV.filter((x) => Math.abs(x[2] - v[2]) <= 2).map((x) => x[0]); return mc('2つの音の音程は', v[0], near.length > 3 ? near : IV.map((x) => x[0]), `${doName(p)}から${doName(q)}まで数えて${v[1]}度。半音${v[2]}個ぶんなので${v[0]}です。`, { fig: staff({ clef: 'g', notes: [{ p, d: 4 }, { p: q, d: 4 }] }), fig2: () => kbFor([midi(p), midi(q)]), play: [midi(p), midi(q)] }); } },
  { id: 'm10', n: 'コード：メジャーとマイナー', sub: '4つ・3つか、3つ・4つか', cards: [
    ['コードは「重ねた3つの音」', 'もとになる音を根音（こんおん）と呼び、英語名がコード名になります。Cはドを根音にした和音です。', () => kbFor([60, 64, 67], { lab: { 60: 'ド', 64: 'ミ', 67: 'ソ' } }), [[60, 64, 67]]],
    ['メジャーは、根音から半音4つ・3つ', '根音から右へ4つ、そこから3つ進んだ鍵盤を押さえます。明るい響きです。', () => kbFor([65, 69, 72], { lab: { 65: 'ファ', 69: 'ラ', 72: 'ド' } }), [[65, 69, 72]]],
    ['マイナーは、半音3つ・4つ', 'まん中の音だけが半音低くなります。小さいmをつけて、Cm、Dmのように書きます。', () => kbFor([62, 65, 69], { lab: { 62: 'レ', 65: 'ファ', 69: 'ラ' } }), [[62, 65, 69]]],
    ['CとCmを聞き比べる', '違うのはまん中の1音だけ。ミがミ♭に下がっています。', () => staff({ clef: 'g', notes: [{ p: T('C4 E4 G4'), d: 4, lab: 'C' }, { p: T('C4 Eb4 G4'), d: 4, lab: 'Cm' }] }), [{ m: [60, 64, 67], d: 2 }, { m: [60, 63, 67], d: 2 }]]
  ], gen: chordQ(['M', 'm'], R1) },
  { id: 'm11', n: 'コード：7・dim・aug・転回形', sub: '試験で問われる形', cards: [
    ['セブンスは4つ目の音を足す', 'メジャーの上に、根音の全音下（短7度）の音を足します。G7はソ・シ・レ・ファです。', () => kbFor([67, 71, 74, 77]), [[67, 71, 74, 77]]],
    ['m7とM7', 'マイナーに短7度を足すとm7、メジャーに長7度（根音の半音下）を足すとM7です。', () => staff({ clef: 'g', notes: [{ p: T('D4 F4 A4 C5'), d: 4, lab: 'Dm7' }, { p: T('F4 A4 C5 E5'), d: 4, lab: 'FM7' }] }), [{ m: [62, 65, 69, 72], d: 2 }, { m: [65, 69, 72, 76], d: 2 }]],
    ['dimは3つ・3つ、augは4つ・4つ', 'ディミニッシュは半音3つずつ、オーギュメントは4つずつ重ねます。', () => staff({ clef: 'g', notes: [{ p: T('B4 D5 F5'), d: 4, lab: 'Bdim' }, { p: T('C4 E4 G#4'), d: 4, lab: 'Caug' }] }), [{ m: [71, 74, 77], d: 2 }, { m: [60, 64, 68], d: 2 }]],
    ['転回形は、並べ直して考える', 'ミ・ソ・ドも、ソ・ド・ミも、音は同じなのでCです。下の音がコード名とは限りません。試験では、3度ずつ積み重なる順に並べ直して根音を探します。', () => staff({ clef: 'g', notes: [{ p: T('C4 E4 G4'), d: 4, lab: '基本' }, { p: T('E4 G4 C5'), d: 4, lab: '第1転回' }, { p: T('G4 C5 E5'), d: 4, lab: '第2転回' }] }), [{ m: [60, 64, 67], d: 2 }, { m: [64, 67, 72], d: 2 }, { m: [67, 72, 76], d: 2 }]]
  ], gen: () => {
    if (R(3)) return chordQ(['7', 'm7', 'M7', 'dim', 'aug'], R2)();
    let r, k, ps; do { r = P(pick(R2)); k = pick(['M', 'm', '7']); ps = chord(r, k); } while (!ps.every(okAcc));
    let ms = ps.map(midi); const t = 1 + R(2); for (let i = 0; i < t; i++) ms = [...ms.slice(1), ms[0] + 12]; if (Math.max(...ms) > 83) ms = ms.map((m) => m - 12);
    return mc('転回形です。鍵盤で押さえているコードは', chName(r, k), [...['M', 'm', '7', 'm7'].map((x) => chName(r, x)), ...R2.map((x) => chName(P(x), k))], `並べ直すと「${names(ps)}」。根音は${doName(r)}で、${chName(r, k)}です。`, { fig: kbFor(ms), play: [ms] });
  } },
  { id: 'm12', n: '調と調号', sub: '♯♭の数から調を見抜く', cards: [
    ['「調」は、中心になる音の決まり', 'ドを中心に「全・全・半・全・全・全・半」の順で並ぶのがハ長調です。中心の音を主音と呼びます。', () => row('C4 D4 E4 F4 G4 A4 B4 C5', 4, { gap: 30 }), [60, 62, 64, 65, 67, 69, 71, 72]],
    ['♯の調は、一番右の♯の半音上', 'いちばん右の♯の音から半音上がったところが主音です。♯1つはファの♯。その半音上のソでト長調です。', () => staff({ clef: 'g', key: 1, w: 150 }), [67, 69, 71, 72, 74, 76, 78, 79]],
    ['♭の調は、右から2番目の♭の音', '♭が2つならシ♭が主音で、変ロ長調です。♭が1つのときだけはヘ長調と覚えます。', () => staff({ clef: 'g', key: -2, w: 150 }), [70, 72, 74, 75, 77, 79, 81, 82]],
    ['♯♭のつく順番', '♯はファ・ド・ソ・レ・ラ・ミ・シ、♭はその逆のシ・ミ・ラ・レ・ソ・ド・ファの順に増えます。', () => staff({ clef: 'g', key: 4, w: 150 })],
    ['同じ調号の短調は、短3度下', '長調の主音から半音3つ下がった音が、同じ調号の短調の主音です。ハ長調ならイ短調です。', () => row('C5 A4'), [72, 69]]
  ], gen: () => { const k = R(4); if (k < 2) return signQ(); const n = pick([-3, -2, -1, 0, 1, 2, 3, 4]); if (k === 2) return mc(`${MAJ[n]}長調の調号は`, sigText(n), [-4, -3, -2, -1, 0, 1, 2, 3, 4].map(sigText), `${MAJ[n]}長調は、${sigText(n)}調です。`, { fig2: () => staff({ clef: 'g', key: n, w: 130 }) }); return mc(`${MAJ[n]}長調と同じ調号の短調（平行調）は`, MIN[n] + '短調', Object.values(MIN).map((x) => x + '短調'), `${MAJ[n]}長調の主音から短3度下がった${MIN[n]}短調です。`); } },
  { id: 'm13', n: '移調', sub: '全部の音を同じだけ動かす', cards: [
    ['移調は、曲ごとの引っ越し', '「高くて歌いにくいので長2度下げる」のように、すべての音を同じ距離だけ動かします。メロディーの形は変わりません。', () => staff({ clef: 'g', notes: [...T('E4 D4 C4').map((p) => ({ p, d: 1 })), { bar: 1 }, ...T('F#4 E4 D4').map((p) => ({ p, d: 1 }))] }), [64, 62, 60, 0, 66, 64, 62]],
    ['半音の数に直して動かす', '短2度＝1、長2度＝2、短3度＝3、長3度＝4、完全4度＝5、完全5度＝7。鍵盤の上で、その数だけ数えれば答えが出ます。', () => keyboard({ from: 60, to: 76, hi: [67, 69], lab: { 67: 'ソ', 69: 'ラ' } }), [67, 69]],
    ['調の名前も同じだけ動く', 'ハ長調を長2度上げるとニ長調。主音を動かせば、新しい調がわかります。', () => staff({ clef: 'g', key: 2, w: 150 }), [60, 62]],
    ['コードは根音だけ動かす', 'Gmを完全4度上げるとCm。mや7の部分はそのままです。', () => staff({ clef: 'g', notes: [{ p: T('G4 Bb4 D5'), d: 4, lab: 'Gm' }, { p: T('C5 Eb5 G5'), d: 4, lab: 'Cm' }] }), [{ m: [67, 70, 74], d: 2 }, { m: [72, 75, 79], d: 2 }]]
  ], gen: () => pick([transNote, transNote, transKey, transChord])() },
  { id: 'm14', n: '伴奏づけ', sub: 'メロディーに合うコードを選ぶ', cards: [
    ['基本は3つのコード', '調の1番目・4番目・5番目の音にできる和音を、Ⅰ・Ⅳ・Ⅴと呼びます。ハ長調ならC・F・Gです。Ⅴは、よくG7の形で使います。', () => staff({ clef: 'g', notes: [{ p: T('C4 E4 G4'), d: 4, lab: 'C' }, { p: T('F4 A4 C5'), d: 4, lab: 'F' }, { p: T('G4 B4 D5 F5'), d: 4, lab: 'G7' }] }), [{ m: [60, 64, 67], d: 2 }, { m: [65, 69, 72], d: 2 }, { m: [67, 71, 74, 77], d: 2 }]],
    ['小節の音が入っているコードを探す', 'メロディーの音を多く含むコードを選びます。ド・ミ・ソならC、ファ・ラならF、シ・レならG7です。', () => staff({ clef: 'g', time: [3, 4], notes: T('F4 A4 F4').map((p) => ({ p, d: 1, lab: doName(p) })) }), [65, 69, 65]],
    ['曲の終わりは、Ⅴ（Ⅴ7）からⅠへ', '多くの曲は、G7からCへ進んで終わります。迷ったら最後の小節から決めると速くなります。', () => staff({ clef: 'g', notes: [{ p: T('G4 B4 D5 F5'), d: 4, lab: 'G7' }, { p: T('C4 E4 G4 C5'), d: 4, lab: 'C' }] }), [{ m: [67, 71, 74, 77], d: 2 }, { m: [60, 64, 67, 72], d: 3 }]],
    ['ヘ長調とト長調の3つ', 'ヘ長調はF・B♭・C7、ト長調はG・C・D7です。', () => staff({ clef: 'g', key: -1, w: 150 })]
  ], gen: accomp },
  { id: 'm15', n: '加線と長い譜読み', sub: '五線の外の音まで速く', cards: [
    ['五線の外は、短い線を足す', '上も下も、線・間・線・間のくり返しは変わりません。ソ（五線のすぐ上）の次のラは、線を1本足した場所です。', () => row('G5 A5'), [79, 81]],
    ['下はド、シ、ラ', 'まん中のドの下は、シ（線の下）、ラ（線を2本足した場所）です。', () => row('C4 B3 A3'), [60, 59, 57]],
    ['迷ったら、近い目印から数える', '下のド・第2線のソ・第3間のド・五線の上のソ。4つの目印から、2つ以内で必ず届きます。', () => row('C4 G4 C5 G5'), [60, 67, 72, 79]]
  ], gen: () => (R(3) ? readQ(TRE3)() : readQ(BAS, 1)()) },
  { id: 'm16', n: '試験形式の総合演習', sub: '伴奏・コード・移調・調号', cards: [
    ['音楽で点を取る順番', 'まず覚えるだけの音楽用語、次に数えれば解けるコードと移調、最後に伴奏づけ。この順で確実に取ります。', () => kbFor([60, 64, 67])],
    ['本番では鍵盤の絵を余白に描く', '試験に鍵盤は持ち込めません。1オクターブ分を描いておき、半音を数えます。白鍵7つを描き、ド・レの右、ファ・ソ・ラの右に黒鍵を足します。', () => keyboard({ from: 60, to: 71, lab: wl(60, 71) })]
  ], gen: () => pick([accomp, accomp, transNote, transKey, transChord, chordQ(['M', 'm', '7', 'm7', 'M7', 'dim', 'aug'], R2), signQ, () => stepById('m9').gen(), () => stepById('m11').gen()])() }
];
const stepById = (id) => STEPS.find((s) => s.id === id);
