// 画面と学習の記録
const SUB = {
  fam: '子ども家庭福祉', psy: '保育の心理学', edu: '教育原理', care: '社会的養護', food: '子どもの食と栄養', prac: '保育実習理論'
};
const ORDER = ['prac', 'fam', 'psy', 'food', 'edu', 'care'];
const DONE = ['保育原理', '社会福祉', '子どもの保健'];
const EXAMS = [['前期', 2027, 4, 17], ['後期', 2027, 10, 23]];
const PASS_STEP = 8; // 音楽ステップは10問中8問でクリア

// ---------- 問題データを読む ----------
const hash = (s) => { let h = 5381; for (const c of s) h = (h * 33 ^ c.codePointAt(0)) >>> 0; return h.toString(36); };
const ITEMS = [], BY = {}, TOPICS = {};
for (const sub in DATA) {
  let top = null, grp = null; TOPICS[sub] = [];
  for (const raw of DATA[sub].split('\n')) {
    const ln = raw.trim(); if (!ln) continue;
    if (ln[0] === '#') { TOPICS[sub].push(top = { n: ln.slice(1).trim(), items: [] }); grp = null; continue; }
    if (ln[0] === '@') { const [f, r] = ln.slice(1).split(' / '); grp = { f: f.trim(), r: r.trim(), rows: [] }; continue; }
    const add = (o, key) => { o.id = sub[0] + sub[1] + hash(key); o.sub = sub; o.top = top.n; ITEMS.push(o); BY[o.id] = o; top.items.push(o); };
    if (ln[0] === '-') {
      const k = ln.indexOf(' = '), r = [ln.slice(2, k), ln.slice(k + 3)]; grp.rows.push(r);
      add({ k: 'p', g: grp, r, d: 0 }, grp.f + r[0]); add({ k: 'p', g: grp, r, d: 1 }, grp.r + r[0]); continue;
    }
    grp = null;
    const [t, e] = ln.split(' // '), m = /^(.*?)\{(.+?)\}(.*)$/.exec(t);
    add({ k: 'f', a: m[1], b: m[3], o: m[2].split('|'), e: e || '' }, m[1] + m[3] + m[2].split('|')[0]);
  }
}
function build(it) {
  const s = SUB[it.sub], base = { id: it.id, s };
  if (it.k === 'p') {
    const from = it.r[it.d], to = it.r[1 - it.d], q = (it.d ? it.g.r : it.g.f).replace('*', from);
    return { ...base, type: 'mc', q, a: to, ch: shuffle([to, ...shuffle(it.g.rows.map((r) => r[1 - it.d]).filter((x) => x !== to)).slice(0, 3)]), e: `${it.r[0]}：${it.r[1]}` };
  }
  const right = it.a + it.o[0] + it.b;
  if (it.o.length > 2 && R(2)) return { ...base, type: 'mc', q: it.a + '（　　）' + it.b, a: it.o[0], ch: shuffle(it.o), e: right + (it.e ? ' ' + it.e : '') };
  const t = R(2) === 0;
  return { ...base, type: 'ox', q: t ? right : it.a + pick(it.o.slice(1)) + it.b, a: t, e: (t ? '' : '正しくは、' + right) + it.e || '文のとおりです。' };
}

// ---------- 記録（端末に保存し、使えるときはアカウントにも同期） ----------
const KEY = 'hoikushi-clear-v1';
let REC = { it: {}, st: {}, te: {}, day: {}, ps: {}, min: 5 }, sync = '';
try { REC = { ...REC, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch (e) { }
const N = (v) => (Number.isFinite(+v) ? +v : 0);
function merge(a, b) {
  const o = { it: {}, st: {}, te: {}, day: {}, ps: {}, min: a.min || 5 };
  for (const src of [a, b || {}]) {
    for (const k in src.it || {}) { const v = [].concat(src.it[k]).map(N); if (!o.it[k] || v[3] > o.it[k][3]) o.it[k] = v; }
    for (const k in src.st || {}) { const v = [].concat(src.st[k]).map(N), c = o.st[k]; o.st[k] = c ? [Math.max(c[0], v[0]), Math.max(c[1], v[1])] : v; }
    for (const k in src.day || {}) o.day[k] = Math.max(o.day[k] || 0, N(src.day[k]));
    for (const k in src.ps || {}) { const v = [].concat(src.ps[k]).map(N); if (!o.ps[k] || v[1] > o.ps[k][1]) o.ps[k] = v; }
    for (const k in src.te || {}) { const m = new Map((o.te[k] || []).map((x) => [x[2], x])); for (const x of src.te[k]) m.set(N(x[2]), [N(x[0]), N(x[1]), N(x[2])]); o.te[k] = [...m.values()].sort((x, y) => x[2] - y[2]).slice(-10); }
  }
  return o;
}
let doc = null, ready = false, busy = false, dirty = false, timer = 0;
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(REC)); } catch (e) { }
  dirty = true; clearTimeout(timer); timer = setTimeout(push, 4000);
}
async function push() {
  if (!doc || !ready || busy || !dirty) return;
  busy = true; dirty = false;
  try { await doc.set(JSON.parse(JSON.stringify(REC))); } catch (e) { dirty = true; }
  busy = false; if (dirty) { clearTimeout(timer); timer = setTimeout(push, 15000); }
}
async function pull() {
  if (!doc) return;
  try {
    const s = await doc.get();
    if (s.exists) { REC = merge(REC, s.data()); try { localStorage.setItem(KEY, JSON.stringify(REC)); } catch (e) { } }
    if (!(s.metadata && s.metadata.fromCache)) { ready = true; sync = 'ok'; if (Object.keys(REC.it).length || Object.keys(REC.st).length) { dirty = true; push(); } }
    if (V.name === 'home' || V.name === 'sub' || V.name === 'music') draw();
  } catch (e) { }
}
(async () => {
  try {
    if (!window.claude || !claude.use) return;
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
    if (!db || !user) return;
    const id = await user.id(); if (!id) return;
    doc = db.doc('data/users/' + id + '/progress'); await pull();
  } catch (e) { }
})();
document.addEventListener('visibilitychange', () => { if (document.hidden) push(); else if (V.name === 'home') pull(); });

const dkey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const count = () => { const k = dkey(); REC.day[k] = (REC.day[k] || 0) + 1; };
function record(id, ok) { const c = REC.it[id] || [0, 0, 0, 0]; REC.it[id] = [ok ? c[0] + 1 : 0, c[1] + 1, c[2] + (ok ? 1 : 0), Date.now()]; count(); save(); }
const st = (it) => REC.it[it.id], learned = (it) => (st(it) || [0])[0] >= 2, half = (it) => (st(it) || [0])[0] === 1, missed = (it) => { const c = st(it); return c && c[1] > 0 && c[0] === 0; };
const stepOK = (s) => (REC.st[s.id] || [0])[0] >= PASS_STEP;
const passed = (s) => !!(REC.ps[s] && REC.ps[s][0]);
const items = (s) => ITEMS.filter((i) => i.sub === s);
function prog(s) {
  const a = items(s); let n = a.length, d = a.filter(learned).length, h = a.filter(half).length;
  if (s === 'prac') { n += STEPS.length * 10; d += STEPS.filter(stepOK).length * 10; }
  return { n, d, h, p: Math.floor(d / n * 100), hp: h / n * 100 };
}
const exam = () => { const t = new Date(); t.setHours(0, 0, 0, 0); for (const e of EXAMS) { const d = new Date(e[1], e[2] - 1, e[3]), n = Math.round((d - t) / 864e5); if (n >= 0) return { n, name: e[0], txt: `${e[2]}月${e[3]}日（土）・${e[3] + 1}日（日）` }; } return { n: 0, name: '後期', txt: '2027年の試験は終了しました' }; };
const left = () => ORDER.filter((s) => !passed(s));
function plan() { // 習得（2回連続正解）までに必要な回数を、残り日数で割る
  let need = 0; for (const s of left()) { for (const i of items(s)) need += Math.max(0, 2 - (st(i) || [0])[0]); if (s === 'prac') need += STEPS.filter((x) => !stepOK(x)).length * 12; }
  return Math.min(200, Math.ceil(need / Math.max(1, exam().n - 14)));
}

// ---------- 出題を選ぶ ----------
function choose(pool, n) {
  const now = Date.now(), g = [[], [], [], []];
  for (const i of shuffle(pool)) { const c = st(i); g[!c ? 1 : c[0] === 0 ? 0 : c[0] === 1 ? 2 : 3].push(i); }
  g[2].sort((a, b) => st(a)[3] - st(b)[3]); g[3].sort((a, b) => st(a)[3] - st(b)[3]);
  const due = g[2].filter((i) => now - st(i)[3] > 6 * 36e5), soon = g[2].filter((i) => !due.includes(i));
  const w = g[0].splice(0, Math.ceil(n / 2)), r = due.splice(0, Math.ceil(n / 3));
  return shuffle([...w, ...r, ...g[1], ...g[0], ...due, ...soon, ...g[3]].slice(0, n));
}

// ---------- 画面 ----------
const app = document.getElementById('app');
let V = { name: 'home' }, S = null, Q = null;
const go = (v) => { stopEar(); V = v; draw(); scrollTo(0, 0); };
const seg = () => `<div class="seg" role="group" aria-label="乗る時間">${[5, 10, 20].map((m) => `<button id="min${m}" data-a="min" data-v="${m}" aria-pressed="${REC.min === m}"><span class="num" style="font-size:24px">${m}</span> 分</button>`).join('')}</div>`;
const bar = (p, h) => `<span class="bar"><i style="width:${p}%"></i><u style="width:${h}%"></u></span>`;
const fig = (svg, snd) => (!svg && snd ? '<button class="snd" data-a="snd">音を鳴らす</button>' : svg ? `<div class="fig">${svg || ''}${snd ? '<button class="snd" data-a="snd">音を鳴らす</button>' : ''}</div>` : '');
const nq = () => REC.min * 2, ne = () => REC.min * 2;

const VIEW = {
  home() {
    const e = exam(), g = plan(), t = REC.day[dkey()] || 0, L = left(), miss = ITEMS.filter((i) => missed(i) && !passed(i.sub)).length;
    return `<div class="top"><div class="in"><div class="cd"><div><h1>${e.name}の筆記試験まで</h1><p>${e.txt}</p></div><div style="white-space:nowrap"><span class="num">${e.n}</span> 日</div></div>
<div class="today"><p>今日 <b class="num" style="font-size:24px">${t}</b> 問 / 目標 <b class="num" style="font-size:24px">${g}</b> 問</p><div class="meter"><i style="width:${Math.min(100, t / Math.max(1, g) * 100)}%"></i></div></div></div></div>
<div class="in"><section class="sec"><h2>今日は何分乗りますか</h2>${seg()}
<button class="big" data-a="mix">残り${L.length}科目から${nq()}問</button>
<div class="two"><button class="big alt" data-a="earmix">耳で聞く</button><button class="big alt" data-a="miss" ${miss ? '' : 'disabled style="opacity:.5"'}>まちがい直し ${miss}問</button></div></section>
<section class="sec"><h2>科目ごとにクリアする</h2><div class="rows">${L.map((s) => { const p = prog(s); return `<button class="row" data-a="sub" data-v="${s}"><span><b>${SUB[s]}</b><br><small>${p.d} / ${p.n} 習得</small></span><span class="num">${p.p}%</span>${bar(p.p, p.hp)}</button>`; }).join('')}</div>
<p class="small">2回続けて正解すると「習得」になります。</p></section>
<section class="sec end"><h2>合格済み</h2><div class="rows">${DONE.map((n) => `<div class="row"><b>${n}</b><span class="ok">合格</span></div>`).join('')}${ORDER.filter(passed).map((s) => `<button class="row" data-a="sub" data-v="${s}"><b>${SUB[s]}</b><span class="ok">合格</span></button>`).join('')}</div>
<p class="small">科目合格は、合格した年を含めて3年間有効です。</p><p class="small">${sync === 'ok' ? '学習の記録は、アカウントに保存しています。ほかの端末でも続きから使えます。' : '学習の記録は、この端末に保存しています。'}</p></section></div>`;
  },
  sub() {
    const s = V.s, p = prog(s), tn = s === 'edu' || s === 'care' ? 10 : 20, te = (REC.te[s] || []).at(-1), mus = STEPS.filter(stepOK).length;
    return `<div class="top"><div class="in"><button class="back" data-a="home">‹ ホーム</button><div class="cd"><h1>${SUB[s]}</h1><div style="white-space:nowrap"><span class="num" style="font-size:56px">${p.p}</span> %</div></div><div class="meter"><i style="width:${p.p}%"></i></div></div></div>
<div class="in">${s === 'edu' || s === 'care' ? `<p class="small" style="padding-top:18px">${s === 'edu' ? '社会的養護' : '教育原理'}とセットの科目です。同じ回に、両方とも6割以上で合格になります。</p>` : ''}
${s === 'prac' ? `<section class="sec"><div class="card"><h2>音楽 16ステップ</h2><p>楽譜が読めないところから、コード・移調・伴奏づけまで順番に進みます。</p>${bar(mus / 16 * 100, 0)}<button class="big" data-a="music">${mus ? 'つづきから' : 'ステップ1から始める'}（${mus} / 16）</button></div></section>` : ''}
<section class="sec">${seg()}<div class="two"><button class="big" data-a="subq">${nq()}問 解く</button><button class="big alt" data-a="subear">耳で聞く</button></div>
<button class="big alt" data-a="test">実力テスト ${tn}問${te ? `<br><span style="font-size:15px">前回 ${te[0]} / ${te[1]}（合格ライン ${Math.ceil(te[1] * .6)}）</span>` : ''}</button></section>
<section class="sec end"><h2>単元</h2><div class="rows">${TOPICS[s].map((t, i) => { const d = t.items.filter(learned).length, h = t.items.filter(half).length, n = t.items.length; return `<button class="row" data-a="topic" data-v="${i}"><span><b>${t.n}</b></span><small>${d === n ? '<span class="ok">クリア</span>' : `${d} / ${n}`}</small>${bar(d / n * 100, h / n * 100)}</button>`; }).join('')}</div>
<button class="big alt" data-a="pass">${passed(s) ? '合格を取り消す' : '本試験で合格した'}</button></section></div>`;
  },
  music() {
    const nx = STEPS.find((s) => !stepOK(s));
    return `<div class="top"><div class="in"><button class="back" data-a="sub" data-v="prac">‹ 保育実習理論</button><h1>音楽 16ステップ</h1><p>1つずつ、図と音で確かめてから10問解きます。${PASS_STEP}問正解でクリアです。</p></div></div>
<div class="in"><section class="sec end"><div class="rows">${STEPS.map((s, i) => { const c = REC.st[s.id]; return `<button class="row" data-a="step" data-v="${s.id}" ${s === nx ? 'style="background:var(--soft);margin:0 -12px;padding-inline:12px;width:calc(100% + 24px);border-radius:12px"' : ''}><span><b>${i + 1}. ${s.n}</b><br><small>${s.sub}</small></span><span>${stepOK(s) ? '<span class="ok">クリア</span>' : c ? `<small>最高 ${c[0]} / 10</small>` : s === nx ? '<span class="ok">次はここ</span>' : ''}</span></button>`; }).join('')}</div>
<p class="small">どのステップからでも始められます。音楽用語と作曲者の問題は、保育実習理論の「単元」にあります。</p></section></div>`;
  },
  lesson() {
    const s = stepById(V.id), c = s.cards[V.i], last = V.i === s.cards.length - 1;
    return `<div class="quiz"><div class="qh"><div><span class="small">ステップ${STEPS.indexOf(s) + 1}　${V.i + 1} / ${s.cards.length}</span><div class="pr"><i style="width:${(V.i + 1) / s.cards.length * 100}%"></i></div></div><button class="off" data-a="music">とじる</button></div>
<div class="mid"><span class="tag">${s.n}</span><h1>${c[0]}</h1>${fig(c[2] && c[2](), c[3])}<p style="font-size:18px;line-height:1.75">${c[1]}</p></div>
<div class="foot"><div class="two" style="${V.i ? '' : 'grid-template-columns:1fr'}">${V.i ? '<button class="big alt" data-a="lprev">もどる</button>' : ''}<button class="big" data-a="${last ? 'drill' : 'lnext'}">${last ? '10問 解く' : '次へ'}</button></div>${last ? '' : '<button class="back" data-a="drill" style="margin:6px auto 0;display:block;padding:10px">説明をとばして問題へ</button>'}</div></div>`;
  },
  quiz() {
    const a = S.ans, d = a !== null, hit = d && a === true, show = d && S.mode !== 'test';
    const head = `<div class="qh"><div><span><b class="num" style="font-size:24px">${S.i + 1}</b> / ${S.list.length}問</span><div class="pr"><i style="width:${(S.i + (d ? 1 : 0)) / S.list.length * 100}%"></i></div></div><button class="off" data-a="off">${S.mode === 'test' ? 'やめる' : '降りる'}</button></div>`;
    let body = '', foot = '';
    const kb = Q.type === 'key' ? `<div class="fig">${keyboard({ from: Q.from, to: Q.to, tap: !d, hi: show ? (Q.any ? [60, 72].map((o) => o + (Q.a % 12)).filter((m) => m <= Q.to) : [Q.a]) : [] })}</div>${Q.note && !d ? `<p class="small">${Q.note}</p>` : ''}` : '';
    if (Q.type === 'ox' && !d) foot = `<div class="ox"><button class="y" data-a="ans" data-v="1"><svg width="60" height="60" viewBox="0 0 68 68" fill="none" stroke="#fff" stroke-width="9" aria-hidden="true"><circle cx="34" cy="34" r="26"/></svg>正しい</button><button class="n" data-a="ans" data-v="0"><svg width="60" height="60" viewBox="0 0 68 68" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" aria-hidden="true"><path d="M12 12L56 56M56 12L12 56"/></svg>誤り</button></div>`;
    const ch = Q.type === 'mc' ? `<div class="ch ${Q.ch.every((c) => c.length < 9) ? 'c2' : ''}">${Q.ch.map((c, i) => `<button data-a="ans" data-v="${i}" ${d ? 'disabled' : ''} class="${show && c === Q.a ? 'r' : show && i === S.pick ? 'w' : ''}">${c}</button>`).join('')}</div>` : '';
    if (Q.type === 'mc' && !d) foot = ch;
    if (d) foot = `<button class="big" data-a="next" style="min-height:76px">${S.i + 1 >= S.list.length ? '結果を見る' : '次の問題'}</button>`;
    if (show) body = `${Q.type === 'mc' ? ch : ''}<div class="ex" role="status"><strong class="${hit ? 'good' : 'bad'}">${hit ? '正解' : '不正解'}${Q.type === 'ox' ? `　答えは${Q.a ? '○' : '×'}` : ''}</strong><span>${Q.e}</span>${Q.fig2 ? fig(Q.fig2()) : ''}</div>`;
    return `<div class="quiz">${head}<div class="mid"><span class="tag">${Q.s}${S.list[S.i].retry ? '（さっきの問題）' : ''}</span><h1 class="q">${Q.q}</h1>${fig(Q.fig, Q.play && (d || Q.fig || Q.type === 'key') && S.mode !== 'test' && (d || Q.fig))}${kb}${body}</div><div class="foot">${foot}</div></div>`;
  },
  result() {
    const L = S.log, ok = L.filter((x) => x.ok).length, bad = [...new Map(L.filter((x) => !x.ok).map((x) => [x.q, x])).values()], t = S.mode === 'test', line = Math.ceil(S.total * .6);
    let ttl = `${L.length}問中 ${ok}問 正解`, msg = '';
    if (t) msg = L.length < S.total ? '途中でやめたため、記録には残していません。' : ok >= line ? `合格ラインの${line}問を超えています。` : `合格ラインまであと${line - ok}問です。`;
    if (S.mode === 'drill') msg = L.length < 10 ? '10問解くと、クリアの判定になります。' : ok >= PASS_STEP ? 'このステップはクリアです。' : `クリアまであと${PASS_STEP - ok}問です。説明を見直すと早く届きます。`;
    if (S.mode === 'ear') { ttl = `${L.length}問を聞きました`; msg = bad.length ? '' : '「あやしい」の印はありません。'; }
    const nx = S.mode === 'drill' && ok >= PASS_STEP && STEPS[STEPS.findIndex((s) => s.id === S.step) + 1];
    return `<div class="quiz"><div class="mid"><span class="tag">${S.title}</span><h1 style="font-size:30px">${ttl}</h1>${msg ? `<p>${msg}</p>` : ''}${bad.length ? `<h2>${S.mode === 'q' || S.mode === 'ear' ? 'また出る問題' : 'まちがえた問題'}</h2><div class="rows">${bad.map((x) => `<div class="row" style="grid-template-columns:1fr"><span><small>${x.q}</small><br>${x.e}</span></div>`).join('')}</div>` : ''}</div>
<div class="foot" style="display:grid;gap:10px">${nx ? `<button class="big" data-a="step" data-v="${nx.id}">次のステップへ</button>` : S.mode === 'drill' && ok < PASS_STEP ? `<button class="big" data-a="step" data-v="${S.step}">説明を見直す</button>` : ''}<div class="two"><button class="big alt" data-a="again">もう一度</button><button class="big ${nx || (S.mode === 'drill' && ok < PASS_STEP) ? 'alt' : ''}" data-a="exit">${S.mode === 'drill' ? 'ステップ一覧' : 'おわる'}</button></div></div></div>`;
  },
  ear() {
    const x = S.list[S.i], b = x.b, ph = S.ph;
    return `<div class="quiz"><div class="qh"><div><span><b class="num" style="font-size:24px">${S.i + 1}</b> / ${S.list.length}問</span><div class="pr"><i style="width:${S.i / S.list.length * 100}%"></i></div></div><button class="off" data-a="off">降りる</button></div>
<div class="ph">${['問題', '考える時間', '答え'].map((t, i) => `<span class="${i <= ph ? 'on' : ''}">${t}</span>`).join('')}</div>
<div class="mid"><span class="tag">${b.s}</span><h1 class="q">${ph === 2 ? b.at : b.qt}</h1>${HAS ? '' : '<p class="small">この画面では音声を使えないため、文字だけで進みます。</p>'}</div>
<div class="foot" style="display:grid;gap:12px"><button class="big playb" data-a="play">${S.on ? '止める' : '再生する'}</button><div class="two"><button class="big alt" data-a="mark" aria-pressed="${!!x.mk}" style="border-color:var(--rt);color:${x.mk ? '#fff' : 'var(--rt)'};${x.mk ? 'background:var(--red)' : ''}">${x.mk ? '印をつけた' : 'あやしい'}</button><button class="big alt" data-a="enext">次の問題</button></div><p class="small">再生中は、画面をつけたままにしてください。</p></div></div>`;
  }
};
function draw() {
  const y = scrollY, id = document.activeElement && document.activeElement.id;
  app.innerHTML = VIEW[V.name](); scrollTo(0, y);
  if (id && document.getElementById(id)) document.getElementById(id).focus({ preventScroll: true });
}

// ---------- 学習の進行 ----------
function start(list, mode, title, back, redo, x = {}) {
  if (!list.length) return go(back);
  stopEar(); S = { list, mode, title, back, redo, i: 0, ans: null, log: [], total: list.length, ...x }; load(); go({ name: 'quiz' });
}
function load() { const e = S.list[S.i]; Q = e.gen ? e.gen() : build(e.it); S.ans = null; S.pick = -1; }
const wrap = (a) => a.map((it) => ({ it }));
function answer(ok, p) {
  if (S.ans !== null) return; const e = S.list[S.i]; S.ans = ok; S.pick = p;
  if (e.it) record(e.it.id, ok); else { count(); save(); }
  if (!e.retry) S.log.push({ ok, q: Q.q, e: Q.type === 'mc' && !Q.e.includes(Q.a) ? `${Q.a}。${Q.e}` : Q.e });
  if (!ok && S.mode === 'q' && !e.retry && S.i + 1 < S.list.length) S.list.splice(Math.min(S.i + 5, S.list.length), 0, { it: e.it, retry: 1 });
  if (S.mode === 'test') return next();
  if (Q.play) play(Q.play);
  draw(); const x = app.querySelector('.ex'); if (x) x.scrollIntoView({ block: 'nearest' });
}
function next() { if (S.i + 1 >= S.list.length) return finish(); S.i++; load(); draw(); scrollTo(0, 0); }
function finish() {
  stopEar();
  if (!S.log.length) return go(S.back);
  const ok = S.log.filter((x) => x.ok).length;
  if (S.mode === 'drill' && S.log.length === 10) { const c = REC.st[S.step] || [0, 0]; REC.st[S.step] = [Math.max(c[0], ok), c[1] + 1]; save(); }
  if (S.mode === 'test' && S.log.length === S.total) { REC.te[S.sub] = [...(REC.te[S.sub] || []), [ok, S.total, Date.now()]].slice(-10); save(); }
  push(); go({ name: 'result' });
}
const drill = (id) => { const s = stepById(id); start(Array.from({ length: 10 }, () => ({ gen: s.gen })), 'drill', `ステップ${STEPS.indexOf(s) + 1}　${s.n}`, { name: 'music' }, () => drill(id), { step: id }); };
const quizOf = (pool, title, back) => { const f = () => start(wrap(choose(pool(), nq())), 'q', title, back, f); f(); };
function test(s) {
  const n = s === 'edu' || s === 'care' ? 10 : 20; let list;
  if (s === 'prac') { // 本試験と同じく、20問のうち6問が音楽
    const mu = TOPICS.prac.filter((t) => t.n.startsWith('音楽')).flatMap((t) => t.items), ot = TOPICS.prac.filter((t) => !t.n.startsWith('音楽')).flatMap((t) => t.items);
    list = [{ gen: accomp }, { gen: stepById('m11').gen }, { gen: transNote }, { gen: pick([transKey, signQ, transChord]) }, ...wrap(shuffle(mu).slice(0, 2)), ...wrap(shuffle(ot).slice(0, 14))];
  } else list = wrap(shuffle(items(s)).slice(0, n));
  start(list, 'test', `${SUB[s]} 実力テスト`, { name: 'sub', s }, () => test(s), { sub: s });
}

// ---------- 耳で聞く ----------
const HAS = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
let run = 0, lock = null;
function stopEar() { run++; if (S) S.on = false; try { if (HAS) speechSynthesis.cancel(); if (lock) lock.release(); } catch (e) { } lock = null; }
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
function say(t) {
  const txt = t.replace(/[『』「」]/g, ' ').replace(/○/g, 'マル').replace(/×/g, 'バツ').replace(/〜/g, 'から').replace(/（.*?）/g, '');
  const max = 2500 + txt.length * 260;
  if (!HAS) return wait(max * .7);
  return new Promise((r) => { const u = new SpeechSynthesisUtterance(txt); u.lang = 'ja-JP'; const v = speechSynthesis.getVoices().find((x) => x.lang.replace('_', '-') === 'ja-JP'); if (v) u.voice = v; u.onend = u.onerror = r; setTimeout(r, max); speechSynthesis.speak(u); });
}
function earBuild(it) {
  const s = SUB[it.sub];
  if (it.k === 'p') return { s, qt: `「${it.r[0]}」といえば？`, at: `${it.r[0]}は、${it.r[1]}。`, e: `${it.r[0]}：${it.r[1]}` };
  const right = it.a + it.o[0] + it.b, t = R(2) === 0; return { s, qt: '○か×か。' + (t ? right : it.a + pick(it.o.slice(1)) + it.b), at: t ? `○。${right}` : `×。正しくは、${right}`, e: right };
}
const ear = (pool, title, back) => {
  const f = () => { const l = choose(pool().filter((i) => !(i.k === 'p' && i.d)), ne()).map((it) => ({ it, b: earBuild(it) })); if (!l.length) return; stopEar(); S = { list: l, mode: 'ear', title, back, redo: f, i: 0, ph: 0, on: false, log: [], total: l.length }; go({ name: 'ear' }); }; f();
};
async function playEar() {
  const me = ++run; S.on = true; draw();
  try { if (navigator.wakeLock) lock = await navigator.wakeLock.request('screen'); } catch (e) { }
  while (me === run) {
    const x = S.list[S.i];
    S.ph = 0; draw(); await say(x.b.qt); if (me !== run) return;
    S.ph = 1; draw(); await wait(4000); if (me !== run) return;
    S.ph = 2; draw(); await say(x.b.at); await wait(900); if (me !== run) return;
    if (earStep()) return;
  }
}
function earLog() { const x = S.list[S.i]; if (x.done) return; x.done = 1; S.log.push({ ok: !x.mk, q: x.b.qt, e: x.b.e }); if (x.mk) record(x.it.id, false); else { count(); save(); } }
function earStep() { earLog(); if (S.i + 1 >= S.list.length) { finish(); return true; } S.i++; S.ph = 0; draw(); return false; }

// ---------- 操作 ----------
const act = {
  home: () => go({ name: 'home' }), min: (v) => { REC.min = +v; save(); draw(); },
  sub: (v) => go({ name: 'sub', s: v }), music: () => go({ name: 'music' }),
  mix: () => quizOf(() => { const n = Math.ceil(nq() * 1.5 / Math.max(1, left().length)); return left().flatMap((s) => choose(items(s), n)); }, '残りの科目', { name: 'home' }),
  miss: () => quizOf(() => ITEMS.filter((i) => missed(i) && !passed(i.sub)), 'まちがい直し', { name: 'home' }),
  earmix: () => ear(() => left().flatMap(items), '耳で聞く', { name: 'home' }),
  subq: () => { const s = V.s; quizOf(() => items(s), SUB[s], V); }, subear: () => { const s = V.s; ear(() => items(s), SUB[s] + '　耳で聞く', V); },
  topic: (v) => { const t = TOPICS[V.s][v]; quizOf(() => t.items, t.n, V); }, test: () => test(V.s),
  pass: () => { REC.ps[V.s] = [passed(V.s) ? 0 : 1, Date.now()]; save(); go({ name: 'home' }); },
  step: (v) => go({ name: 'lesson', id: v, i: 0 }), lnext: () => go({ ...V, i: V.i + 1 }), lprev: () => go({ ...V, i: V.i - 1 }), drill: () => drill(V.id),
  snd: () => { if (V.name === 'lesson') play(stepById(V.id).cards[V.i][3]); else if (Q && Q.play) play(Q.type === 'key' && S.ans === null && Q.fig ? Q.play.slice(0, 1) : Q.play); },
  ans: (v) => { if (Q.type === 'ox') answer((v === '1') === Q.a, -1); else answer(Q.ch[+v] === Q.a, +v); },
  next, off: () => { if (S.mode === 'ear' && (S.ph > 0 || S.list[S.i].mk)) earLog(); finish(); }, again: () => S.redo(), exit: () => go(S.back),
  play: () => { if (S.on) { stopEar(); draw(); } else playEar(); }, mark: () => { const x = S.list[S.i]; x.mk = !x.mk; draw(); },
  enext: () => { const on = S.on; stopEar(); if (!earStep() && on) playEar(); }
};
function tapKey(k) {
  if (!Q || Q.type !== 'key' || S.ans !== null) return; const m = +k.dataset.m;
  const ok = Q.any ? m % 12 === Q.a % 12 : m === Q.a; if (Q.any && ok) Q.play = [m];
  answer(ok, m); if (!ok) { const w = app.querySelector(`.kb [data-m="${m}"]`); if (w && S.mode !== 'test') w.classList.add('ng'); }
}
app.addEventListener('click', (e) => { const k = e.target.closest('.kb.tap .k'); if (k) return tapKey(k); const b = e.target.closest('[data-a]'); if (b && !b.disabled) act[b.dataset.a](b.dataset.v); });
app.addEventListener('keydown', (e) => { const k = e.target.closest('.kb.tap .k'); if (k && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); tapKey(k); } });
draw();
