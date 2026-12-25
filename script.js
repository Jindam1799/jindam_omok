/* 덩이 오목 · 놀이 규칙과 화면
   HSK 4급 짝꿍어휘: hsk4.js  /  회화: data.js + 병음·덩어리 study.js  /  그림: img  /  기록: localStorage 'deongi-omok-v1' */
{
const N = 11, GRID0 = 110 / 12, STEP = 98 / 12;          // 바둑판 그림(1200)에서 첫 줄 위치와 간격(%)
const UNDO = 2;                                          // 한 판에 무를 수 있는 횟수
const PRAISE = [['绝妙！', '기막힌 묘수예요!'], ['厉害！', '대단해요!'], ['佩服！', '감탄했어요!'], ['完美！', '완벽해요!']];
const CHEER = [['可惜！', '아깝다!'], ['没关系！', '괜찮아요!'], ['加油！', '힘내요!']];
const PANDA = [['该我了！', '내 차례!'], ['看我的！', '나를 봐요!'], ['嗯……', '음…'], ['下这儿！', '여기에 둘래!']];

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const rnd = n => Math.floor(Math.random() * n), pick = a => a[rnd(a.length)];
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const key = q => q.id || q.cnA + q.cnB;
const spkBtn = (t, cls = 's') => `<button type="button" class="spk ${cls}" data-say="${esc(t)}" aria-label="중국어 듣기"><svg><use href="#i-spk"/></svg></button>`;
const zh = t => `<div class="zh" lang="zh-CN">${esc(t)}</div>`;
const pyOf = t => typeof PINYIN !== 'undefined' && PINYIN[t] || '';
const chunksOf = t => typeof CHUNKS !== 'undefined' && CHUNKS[t] || null;
const ansPy = t => { const c = chunksOf(t); return c ? c.map(x => x[1] + (/，$/.test(x[0]) ? ',' : '')).join(' ') : ''; };

/* ---------- 문제 ----------
   회화:  cnA 질문 → cnB 대답      짝꿍:  zh 짝꿍어휘 · py · ko 뜻 · w 단어 · c 덩어리 */
const ALL = [...new Map(allQuizData.map(q => [key(q), q])).values()];       // 회화: 같은 문제는 한 번만
const LESSONS = [...new Set(ALL.map(q => q.lesson))].sort((a, b) => a - b);
const SEC = 50, H4 = HSK4.flatMap(([no, w, wpy, wko, ps]) => ps.map(([c, py, ko], i) => ({ id: `h4-${no}-${i + 1}`, sec: Math.ceil(no / SEC), no, w, wpy, wko, c: c.split('/'), zh: c.replace(/\//g, ''), py, ko })));
const SECS = [...new Set(H4.map(q => q.sec))], byNo = new Map(); H4.forEach(q => byNo.set(q.no, [...(byNo.get(q.no) || []), q]));
const isPair = q => !!q.id, zhOf = q => q.zh || q.cnB, koOf = q => q.ko || q.krB;
const pieces = q => isPair(q) ? q.c : (chunksOf(q.cnB) || []).map(x => x[0]);
const canBuild = q => isPair(q) ? q.c.length >= 2 && q.zh.length >= 4 : pieces(q).length >= 3;     // 승부수로 낼 수 있는 문제
const stems = t => new Set((t.match(/[가-힣]{2,}/g) || []).map(x => x.slice(0, 2)));
const near = (a, b) => { const A = stems(a); return [...stems(b)].some(x => A.has(x)); };          // 뜻이 비슷하면 함께 내지 않음

/* ---------- 기록 ---------- */
let st = { set: 'h4', secs: [1], mode: 'panda', level: 1, lessons: [LESSONS[0]], music: true, seen: false, learned: {}, weak: {}, win: 0 };
try { st = { ...st, ...JSON.parse(localStorage.getItem('deongi-omok-v1') || '{}') }; } catch (e) {}
st.lessons = st.lessons.filter(l => LESSONS.includes(l)); if (!st.lessons.length) st.lessons = [LESSONS[0]];
st.secs = st.secs.filter(x => SECS.includes(x)); if (!st.secs.length) st.secs = [1];
const save = () => { try { localStorage.setItem('deongi-omok-v1', JSON.stringify(st)); } catch (e) {} };

/* ---------- 소리 ---------- */
try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}   // 아이폰 무음 스위치
let ac = null, bgm = null, bgmName = '';
const VOL = .32, LOW = .05;
function wake() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume(); } catch (e) {} }
function tone(f, t, d, v, type = 'triangle') {
  if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + t;
  o.type = type; o.frequency.setValueAtTime(f, s); g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(v, s + .008); g.gain.exponentialRampToValueAtTime(.0008, s + d);
  o.connect(g).connect(ac.destination); o.start(s); o.stop(s + d + .02);
}
const sfx = {                                             // 궁상각치우(도레미솔라)로 튕기는 소리
  stone() { tone(190, 0, .09, .5, 'sine'); tone(900, 0, .03, .12, 'square'); },
  ok() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .09, .5, .22)); },
  no() { [440, 392, 330].forEach((f, i) => tone(f, i * .14, .4, .16)); },
  card() { tone(660, 0, .1, .14); },
  win() { [523, 587, 659, 784, 880, 1047, 1175, 1319].forEach((f, i) => tone(f, i * .11, .8, .2)); }
};
function music(name) {
  bgmName = name; if (bgm) { bgm.pause(); bgm = null; } if (!st.music || !name) return;
  bgm = new Audio(name === 'main' ? pick(['main1.mp3', 'main2.mp3']) : 'lobby.mp3'); bgm.volume = VOL;
  if (name === 'main') bgm.onended = () => music('main'); else bgm.loop = true;
  bgm.play().catch(() => {});
}
const dim = on => { if (bgm) bgm.volume = on ? LOW : VOL; };
function drawMusic() { document.body.classList.toggle('off', !st.music); $$('.onoff').forEach(e => e.textContent = st.music ? '켜짐' : '꺼짐'); }

const synth = window.speechSynthesis; let voices = [];
function loadVoices() { if (!synth) return; const v = synth.getVoices(), n = x => x.lang.replace('_', '-').toLowerCase(); voices = v.filter(x => n(x) === 'zh-cn'); if (!voices.length) voices = v.filter(x => n(x).startsWith('zh') && !/hk|yue/.test(n(x))); }
loadVoices(); if (synth) synth.addEventListener && synth.addEventListener('voiceschanged', loadVoices);
const jv = () => window.JindamVoice;                      // 진담 공용 음성(Azure). 준비된 글은 그 소리로, 없으면 기기 목소리로
const canSpeak = t => !!synth && (voices.length > 0 || !!(jv() && jv().has(t)));
const ready = l => { if (jv() && jv().prefetch) jv().prefetch(l.flatMap(q => isPair(q) ? [q.zh] : [q.cnA, q.cnB])); };   // 미리 받아 두기
let vA = null, vB = null;
function twoVoices() { const f = voices.find(v => /xiaoxiao|tingting|yaoyao|lili|female/i.test(v.name)) || voices[0], m = voices.find(v => /yunxi|yunjian|kangkang|\bmale/i.test(v.name)) || voices.find(v => v !== f) || f; [vA, vB] = Math.random() < .5 ? [f, m] : [m, f]; }
function say(text, voice, btn) {
  if (!synth) return; synth.cancel(); $$('.speaking').forEach(e => e.classList.remove('speaking'));
  const u = new SpeechSynthesisUtterance(text); u.lang = 'zh-CN'; u.rate = .85; if (voice) u.voice = voice;
  if (btn) { btn.classList.add('speaking'); u.onend = u.onerror = () => btn.classList.remove('speaking'); }
  synth.speak(u);
}
const hush = () => synth && synth.cancel();

/* ---------- 종이 창 ---------- */
const sheet = $('#sheet'), veil = $('#veil'); let onSheet = null;
function open(html, handler) { sheet.innerHTML = html; onSheet = handler || null; veil.hidden = false; sheet.scrollTop = 0; sheet.style.animation = 'none'; void sheet.offsetWidth; sheet.style.animation = ''; sheet.focus({ preventScroll: true }); }
function close() { veil.hidden = true; onSheet = null; hush(); }
sheet.addEventListener('click', e => {
  const s = e.target.closest('[data-say]'); if (s) { say(s.dataset.say, s.dataset.v === 'b' ? vB : vA, s); return; }
  const b = e.target.closest('[data-do]'); if (b && onSheet) onSheet(b.dataset.do, b);
});
function confirmBox(msg, yes, fn) { open(`<h2>${msg}</h2><div class="btns"><button type="button" class="btn sub" data-do="no">계속 두기</button><button type="button" class="btn" data-do="yes">${yes}</button></div>`, d => { close(); if (d === 'yes') fn(); }); }
function rules(then) {
  open(`<h2>놀이 방법</h2><div class="how">
  <img src="img/b.webp" alt=""><p><b>맞히면 내 돌</b>자리를 누르면 문제가 나와요. 듣고 뜻을 고르거나, 뜻을 보고 짝꿍어휘를 고르면 돌이 놓여요.</p>
  <img src="img/sb.webp" alt=""><p><b>틀리면 씨앗</b>그 자리에 씨앗이 심겨요. 상대는 거기에 둘 수 없어요. 내 차례에 다시 눌러 맞히면 돌로 자라요.</p>
  <img src="img/bg.webp" alt=""><p><b>도움 없이 맞히면 황금 돌</b>글자, 뜻, 병음 보기를 누르지 않고 맞혀 보세요.</p>
  <img src="img/deongi-think.webp" alt=""><p><b>다섯 번째 돌은 승부수</b>덩어리를 순서대로 이어 완성해야 이겨요. 기회는 두 번!</p></div>
  <p class="tip">가로, 세로, 대각선으로 내 돌 다섯 개를 먼저 이으면 이겨요.</p>
  <button type="button" class="btn big" data-do="ok">${then ? '좋아요, 시작!' : '알겠어요'}</button>`, () => { close(); st.seen = true; save(); if (then) then(); });
}

/* ---------- 첫 화면 ---------- */
function drawLobby() {
  $$('#segMode button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === st.mode));
  $$('#segLevel button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === st.level)); $('#segLevel').hidden = st.mode !== 'panda';
  $$('#segSet button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === st.set));
  const h4 = st.set === 'h4', box = $('#lessons'), done = l => l.filter(q => st.learned[key(q)]).length; box.className = h4 ? 'secs' : '';
  if (h4) {
    box.innerHTML = SECS.map(n => { const l = H4.filter(q => q.sec === n); return `<button type="button" data-l="${n}" aria-pressed="${st.secs.includes(n)}" aria-label="구간 ${n}, 단어 ${(n - 1) * SEC + 1}부터 ${n * SEC}"><i style="width:${done(l) / l.length * 100}%"></i>${n}</button>`; }).join('');
    const n = st.secs[0]; $('#picked').textContent = st.secs.length > 1 ? `구간 ${st.secs.join(', ')} · 단어 ${st.secs.length * SEC}개` : `구간 ${n} · 단어 ${(n - 1) * SEC + 1}–${n * SEC} · 책 ${n * 10}–${n * 10 + 9}쪽`;
    $('#learned').textContent = `익힌 짝꿍 ${done(H4)} / ${H4.length}`;
  } else {
    box.innerHTML = LESSONS.map(l => `<button type="button" data-l="${l}" aria-pressed="${st.lessons.includes(l)}">${l}과<small>${esc(typeof LESSON_TITLES !== 'undefined' && LESSON_TITLES[l] || '')}</small></button>`).join('');
    $('#picked').textContent = ''; $('#learned').textContent = `익힌 말 ${done(ALL)} / ${ALL.length}`;
  }
  $('#pickL').textContent = h4 ? '공부할 구간을 골라요' : '공부할 과를 골라요'; drawMusic();
}
$('#segSet').onclick = e => { const b = e.target.closest('button'); if (b) { st.set = b.dataset.v; save(); drawLobby(); } };
$('#segMode').onclick = e => { const b = e.target.closest('button'); if (b) { st.mode = b.dataset.v; save(); drawLobby(); } };
$('#segLevel').onclick = e => { const b = e.target.closest('button'); if (b) { st.level = +b.dataset.v; save(); drawLobby(); } };
$('#lessons').onclick = e => {
  const b = e.target.closest('button'); if (!b) return; const l = +b.dataset.l, k = st.set === 'h4' ? 'secs' : 'lessons';
  if (st[k].includes(l)) { if (st[k].length > 1) st[k] = st[k].filter(x => x !== l); } else st[k] = [...st[k], l].sort((a, c) => a - c);
  save(); const y = $('#lessons').scrollTop; drawLobby(); $('#lessons').scrollTop = y;
};
function show(game) { $('#lobby').hidden = game; $('#game').hidden = !game; document.body.classList.toggle('play', game); music(game ? 'main' : 'lobby'); if (!game) drawLobby(); }

/* ---------- 한 판 ---------- */
let G = null, gameNo = 0;
const cell = (r, c) => $(`#board [data-r="${r}"][data-c="${c}"]`);
const inb = (r, c) => r >= 0 && r < N && c >= 0 && c < N;
const DIR = [[0, 1], [1, 0], [1, 1], [1, -1]];
function newGame() {
  gameNo++; G = { turn: 'b', bd: Array.from({ length: N }, () => Array(N).fill(null)), hist: [], undo: UNDO, deck: [], cur: null, over: false, busy: false, last: null, log: [], grown: 0 };
  G.pool = st.set === 'h4' ? H4.filter(q => st.secs.includes(q.sec)) : ALL.filter(q => st.lessons.includes(q.lesson)); fill(); ready(G.deck.slice(0, 5));
  $('#range').textContent = st.set === 'h4' ? 'HSK 4급 · 구간 ' + st.secs.join(', ') : st.lessons.map(l => l + '과').join(' · ');
  const b = $('#board'); b.innerHTML = '';
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { const x = document.createElement('button'); x.type = 'button'; x.dataset.r = r; x.dataset.c = c; x.style.left = GRID0 + c * STEP + '%'; x.style.top = GRID0 + r * STEP + '%'; b.append(x); }
  $('#pB b').textContent = '덩이'; $('#pW b').textContent = st.mode === 'panda' ? '곤곤' : '판다';
  draw(); speak(null, st.mode === 'panda' ? '덩이가 먼저! 자리를 눌러 보세요.' : '덩이(검은 돌) 먼저 두세요.');
}
const face = (side, mood) => { $(side === 'b' ? '#pB .face' : '#pW .face').src = `img/${side === 'b' ? 'deongi' : 'panda'}-${mood}.webp`; };
function speak(z, k) { $('#say b').textContent = z || ''; $('#say span').textContent = k || ''; }
const nameOf = s => s === 'b' ? '덩이' : st.mode === 'panda' ? '곤곤' : '판다';
function draw() {
  for (const x of $('#board').children) {
    const r = +x.dataset.r, c = +x.dataset.c, v = G.bd[r][c], id = v ? (v.seed ? 's' + v.p : v.p + (v.gold ? 'g' : '')) : '';
    if (x.dataset.id !== id) { x.dataset.id = id; x.innerHTML = v ? `<img src="img/${id}.webp" alt="">` : ''; }
    x.className = (v ? v.seed ? 'seed' + (v.p === G.turn && !G.over ? ' mine' : ' st') : 'st' : '') + (G.last && G.last[0] === r && G.last[1] === c ? ' last' : '');
    x.setAttribute('aria-label', `${r + 1}줄 ${c + 1}칸 ` + (v ? nameOf(v.p) + (v.seed ? ' 씨앗' : ' 돌') : '빈자리'));
  }
  $('#board').classList.toggle('go', !G.busy && !G.over);
  $('#pB').classList.toggle('on', G.turn === 'b' && !G.over); $('#pW').classList.toggle('on', G.turn === 'w' && !G.over);
  $('#undo b').textContent = G.undo; $('#undo').disabled = !G.undo || !G.hist.length || G.busy || G.over;
  if (!G.over) { face('b', 'normal'); face('w', G.turn === 'w' && st.mode === 'panda' ? 'think' : 'normal'); }
}
function lineAt(r, c, p) {                                // (r,c)에 p의 돌이 있다고 볼 때 이어지는 다섯 개
  for (const [a, b] of DIR) { const L = [[r, c]]; for (const s of [1, -1]) { let y = r + a * s, x = c + b * s; while (inb(y, x) && G.bd[y][x] && !G.bd[y][x].seed && G.bd[y][x].p === p) { s > 0 ? L.push([y, x]) : L.unshift([y, x]); y += a * s; x += b * s; } } if (L.length >= 5) return L; }
  return null;
}
function fill() {                                         // 지난번에 틀린 말 → 처음 보는 말 → 익힌 말
  const d = shuffle(G.pool), w = d.filter(q => st.weak[key(q)]), o = d.filter(q => !st.weak[key(q)]), r = [...o.filter(q => !st.learned[key(q)]), ...o.filter(q => st.learned[key(q)])];
  G.deck = w.length ? [...shuffle([...w.slice(0, 3), ...r.slice(0, 4)]), ...w.slice(3), ...r.slice(4)] : r;
}
function nextQ(build) {
  if (!G.deck.length) fill();
  let i = build ? G.deck.findIndex(canBuild) : 0; if (i < 0) { const m = G.pool.filter(canBuild); return m.length ? pick(m) : G.deck.shift(); }
  let q = G.deck.splice(i, 1)[0]; if (isPair(q)) { G.flip = !G.flip; q = { ...q, flip: !G.flip }; }      // 듣고 뜻 고르기 ↔ 뜻 보고 짝꿍 고르기
  ready(G.deck.slice(0, 5)); return q;
}
$('#board').onclick = e => {
  const x = e.target.closest('button'); if (!x || G.busy || G.over) return; const r = +x.dataset.r, c = +x.dataset.c, v = G.bd[r][c];
  if (v && !(v.seed && v.p === G.turn)) return;
  const decisive = !!lineAt(r, c, G.turn); let q;
  if (v) q = v.q; else { if (!G.cur || (decisive && !canBuild(G.cur))) { if (G.cur) G.deck.push(G.cur); G.cur = nextQ(decisive); } q = G.cur; }   // 자리를 바꿔도 문제는 그대로
  x.classList.add('pick'); dim(true);
  quiz(q, { chunk: decisive && pieces(q).length >= 2, back: true, okText: '따라 말했어요 · 돌 놓기', noText: '씨앗 심기' }, res => { x.classList.remove('pick'); dim(false); if (res) settle(r, c, q, res); });
};
function settle(r, c, q, res) {
  const p = G.turn, was = G.bd[r][c]; G.hist.push(JSON.stringify({ bd: G.bd, turn: p, last: G.last, grown: G.grown, log: G.log.length }));
  if (!was) G.cur = null;
  G.log.push({ q, ok: res.ok, p, gold: res.gold }); mark(q, res.ok);
  if (res.ok && was) G.grown++;
  G.bd[r][c] = res.ok ? { p, q, gold: res.gold } : { p, q, seed: true }; G.last = [r, c]; sfx.stone();
  if (res.ok) { const L = lineAt(r, c, p); if (L) return finish(p, L); }
  pass(res.ok ? null : '씨앗을 심었어요. 다시 맞히면 돌로 자라요.');
}
function mark(q, ok) { const k = key(q); if (ok) { st.learned[k] = 1; if (st.weak[k] && --st.weak[k] <= 0) delete st.weak[k]; } else st.weak[k] = 2; save(); }
function pass(note) {
  G.turn = G.turn === 'b' ? 'w' : 'b';
  if (!G.bd.some(row => row.some(v => !v || (v.seed && (st.mode === 'duo' || v.p === 'b'))))) return finish(null);
  if (st.mode === 'panda' && G.turn === 'w') { if (!G.bd.some(row => row.some(v => !v))) { G.turn = 'b'; draw(); return speak(null, '빈자리가 없어요. 씨앗을 키워 보세요!'); } G.busy = true; draw(); const m = pick(PANDA); speak(m[0], note || m[1]); const id = gameNo; setTimeout(() => { if (id === gameNo) panda(); }, 950); return; }
  draw(); speak(null, note || `${nameOf(G.turn)} 차례예요.`);
}
$('#undo').onclick = () => {
  if ($('#undo').disabled) return; const h = JSON.parse(G.hist.pop()); G.bd = h.bd; G.turn = h.turn; G.last = h.last; G.grown = h.grown; G.log.length = h.log; G.undo--; G.cur = null; draw(); speak(null, '한 수 물렀어요. 다시 두세요.');
};
$('#again').onclick = () => { if (G.over || !G.hist.length) newGame(); else confirmBox('이 판을 그만두고<br>새 판을 시작할까요?', '새 판', newGame); };

/* ---------- 판다의 수: 다섯 칸 창을 훑어 점수를 매김 (어려움은 늘 가장 좋은 자리) ---------- */
const ME = [2, 12, 90, 900, 1e6], YOU = [1, 9, 70, 700, 6e4];
function score(r, c, me) {
  let s = 0; for (const [a, b] of DIR) { let three = 0; for (let k = -4; k <= 0; k++) { let m = 0, y = 0, ok = true; for (let i = 0; i < 5; i++) { const R = r + a * (k + i), C = c + b * (k + i); if (!inb(R, C)) { ok = false; break; } const v = G.bd[R][C]; if (!v) continue; if (v.seed) { ok = false; break; } v.p === me ? m++ : y++; } if (!ok || (m && y)) continue; s += m ? ME[m] : y ? YOU[y] : ME[0]; if (y === 3 || m === 3) three++; } if (three > 1) s += 2500; }
  return s + (5 - Math.max(Math.abs(r - 5), Math.abs(c - 5))) * .6;
}
function panda() {
  const L = []; for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (!G.bd[r][c]) L.push([score(r, c, 'w'), r, c]);
  L.sort((a, b) => b[0] - a[0]); let m = L[0];
  if (st.level === 1) { if (Math.random() < (L[0][0] >= 5e4 ? .25 : .75)) m = L[Math.min(L.length - 1, 1 + rnd(9))]; }   // 쉬움: 딴생각을 자주 함
  else if (st.level === 2) { if (Math.random() < (L[0][0] >= 5e4 ? .08 : .45)) m = L[Math.min(L.length - 1, 1 + rnd(6))]; }   // 보통: 가끔 딴생각
  const [, r, c] = m; G.bd[r][c] = { p: 'w' }; G.last = [r, c]; G.busy = false; sfx.stone(); const W = lineAt(r, c, 'w'); if (W) return finish('w', W); pass();
}

/* ---------- 문제 창 ---------- */
function options(q) {                                     // 회화의 보기 3개
  const no = new Set([q.cnB, ...(typeof ALSO_OK !== 'undefined' && ALSO_OK[q.cnA] || [])]), f = l => l.filter(x => x.cnA !== q.cnA && !no.has(x.cnB));
  const out = []; for (const x of [...shuffle(f(ALL.filter(x => st.lessons.includes(x.lesson)))), ...shuffle(f(ALL))]) if (!out.includes(x.cnB)) { out.push(x.cnB); if (out.length === 2) break; }
  return shuffle([q.cnB, ...out]);
}
function pairOptions(q) {                                 // 짝꿍의 보기 3개: 같은 단어의 다른 짝꿍 하나 + 같은 구간의 다른 단어
  const L = [q], same = shuffle(byNo.get(q.no).filter(x => x.zh !== q.zh && x.ko !== q.ko))[0]; if (same) L.push(same);
  const ok = x => L.every(y => x.zh !== y.zh && x.ko !== y.ko && !near(x.ko + ' ' + x.wko, y.ko + ' ' + y.wko)), far = x => Math.abs(x.zh.length - q.zh.length);
  for (const x of shuffle(H4.filter(x => x.sec === q.sec && x.no !== q.no)).sort((a, b) => far(a) - far(b))) { if (L.length === 3) break; if (ok(x)) L.push(x); }
  return shuffle(L);
}
function decoys(q) {                                      // 짝꿍 승부수에 섞는 덩어리
  const out = [], n = Math.max(2, 5 - q.c.length);
  for (const x of shuffle(H4.filter(x => x.sec === q.sec && x.no !== q.no && !near(x.ko + ' ' + x.wko, q.ko + ' ' + q.wko)))) for (const t of shuffle(x.c)) if (out.length < n && /^[\u3400-\u9fff]{2,}$/.test(t) && !q.zh.includes(t) && !out.includes(t)) { out.push(t); break; }
  return out;
}
function quiz(q, o, done) {
  const P = isPair(q); twoVoices(); let hint = false, tries = 2, z = false, k = false;
  const build = o.chunk, sound = P ? q.zh : q.cnA, listen = !build && !(P && q.flip) && canSpeak(sound);   // 소리를 낼 수 있을 때만 듣기 문제
  const mute = !P && !canSpeak(sound); if (mute) z = true;
  /* 위쪽 물음 칸 */
  const askHTML = P && !listen ? `<div class="ask mean"><div class="ko">${esc(q.ko)}</div></div>` : `<div class="ask">${spkBtn(sound, 'q')}<div id="askT"></div></div>`;
  const drawT = () => {
    const t = $('#askT'); if (t) t.innerHTML = (z ? zh(sound) + `<div class="py">${esc(P ? q.py : pyOf(q.cnA))}</div>` : '') + (k && !P ? `<div class="ko">${esc(q.krA)}</div>` : '') || `<div class="ko">${P ? '잘 듣고 뜻을 찾아보세요.' : '잘 듣고 대답을 찾아보세요.'}</div>`;
    $$('.tools [data-do]').forEach(b => { if (b.dataset.do !== 'hear') b.setAttribute('aria-pressed', b.dataset.do === 'z' ? z : k); }); sheet.classList.toggle('showpy', P && !listen && z);
  };
  const T = (d, t) => `<button type="button" class="btn sub" data-do="${d}">${t}</button>`;
  const tools = `<div class="tools">${P ? listen ? T('z', '글자 보기') : (build && canSpeak(sound) ? T('hear', '소리 듣기') : '') + T('z', '병음 보기') : T('z', '글자 보기') + (build ? '' : T('k', '뜻 보기'))}</div>`;
  const back = o.back ? '<div class="links"><button type="button" class="txt" data-do="back">다른 자리에 둘래요</button></div>' : '';
  const common = d => {
    if (d === 'z') { z = !z; hint = hint || !mute; drawT(); return true; } if (d === 'k') { k = !k; hint = true; drawT(); return true; }
    if (d === 'hear') { hint = true; say(sound, vB); return true; } if (d === 'back') { close(); done(null); return true; }
  };
  /* 맞고 틀린 뒤: 따라 말하기 */
  const card = (t, py, ko, a) => `<div class="qa ${a ? 'a' : ''}">${spkBtn(t).replace('data-say', a ? 'data-v="b" data-say' : 'data-say')}<div>${zh(t)}<div class="py">${esc(py)}</div><div class="ko">${esc(ko)}</div></div></div>`;
  const end = ok => {
    hush(); const gold = ok && !hint && !mute, m = pick(ok ? PRAISE : CHEER); ok ? sfx.ok() : sfx.no();
    const body = !P ? card(q.cnA, pyOf(q.cnA), q.krA) + card(q.cnB, ansPy(q.cnB), q.krB, 1)
      : card(q.zh, q.py, q.ko, 1) + `<div class="kin"><p><b lang="zh-CN">${esc(q.w)}</b> <span class="py">${esc(q.wpy)}</span> ${esc(q.wko)}</p><div>${byNo.get(q.no).filter(x => x.id !== q.id).map(x => `<button type="button" data-say="${esc(x.zh)}"><span lang="zh-CN">${esc(x.zh)}</span><small>${esc(x.ko)}</small></button>`).join('')}</div></div>`;
    open(`<div class="res"><img src="img/deongi-${ok ? 'happy' : 'sad'}.webp" alt=""><div>${zh(m[0])}<p>${m[1]}${gold ? '<br><b>도움 없이 맞혔어요. 황금 돌!</b>' : ''}</p></div></div>${body}
      <p class="tip">${ok ? '소리 내어 따라 말해 보세요.' : '소리 내어 읽고 기억해 두세요.'}</p>
      <button type="button" class="btn big ${ok ? 'green' : ''}" data-do="go">${ok ? o.okText : o.noText}</button>`, () => { close(); done({ ok, gold }); });
    setTimeout(() => { if (!veil.hidden && $('.qa.a')) say(zhOf(q), vB, $('.qa.a .spk')); }, 650);
  };

  if (!build) {
    const L = P ? pairOptions(q) : options(q), txt = x => !P ? `<span lang="zh-CN">${esc(x)}</span>` : listen ? `<span class="ko">${esc(x.ko)}</span>` : `<span lang="zh-CN">${esc(x.zh)}</span><small class="py">${esc(x.py)}</small>`;
    const spk = x => P && listen ? '' : spkBtn(P ? x.zh : x).replace('data-say', 'data-v="b" data-say');
    open(`<h2>${o.title || (!P ? '듣고 알맞은 대답을 골라요' : listen ? '듣고 알맞은 뜻을 골라요' : '뜻에 맞는 짝꿍어휘를 골라요')}</h2>${askHTML}${tools}${L.map((x, i) => `<div class="ch">${spk(x)}<button type="button" class="pk" data-do="p${i}">${txt(x)}</button></div>`).join('')}${back}`, d => { if (!common(d) && d[0] === 'p') { const x = L[+d.slice(1)]; end(P ? x.id === q.id : x === q.cnB); } });
  } else {
    const C = P ? [...q.c, ...decoys(q)].map(t => [t, '']) : chunksOf(q.cnB), need = pieces(q), n = need.length;
    let sh = shuffle(C.map((_, i) => i)); for (let t = 0; t < 9 && sh.filter(i => i < n).every((v, i) => v === i); t++) sh = shuffle(sh); let put = [], lock = false;
    const cd = (i, d, cls = '') => `<button type="button" class="cd ${cls}" data-do="${d}" lang="zh-CN">${C[i][1] ? `<span class="py">${esc(C[i][1])}</span>` : ''}${esc(C[i][0])}</button>`;
    const drawC = () => { $('.slots').innerHTML = put.map((i, m) => cd(i, 'r' + m)).join('') + (P ? '<span class="gap"></span>'.repeat(n - put.length) : ''); $('.cards').innerHTML = sh.map(i => cd(i, 'c' + i, put.includes(i) ? 'used' : '')).join(''); };
    open(`<h2>${P ? '승부수! 덩어리를 이어<br>짝꿍어휘를 완성하세요' : '승부수! 덩어리를 이어 대답하세요'}</h2>${askHTML}${tools}${P ? `<p class="py hintpy">${esc(q.py)}</p>` : `<div class="qa x"><div><div class="ko">${esc(q.krB)}</div></div></div>`}<div class="slots" aria-label="완성할 말"></div><div class="cards"></div><p class="tip" id="ctip">${P ? `덩어리 ${n}개를 골라 순서대로 놓아요. ` : ''}기회는 두 번이에요.</p>${back}`, d => {
      if (common(d) || lock) return;
      if (d[0] === 'r') { put.splice(+d.slice(1), 1); drawC(); return; }
      if (d[0] !== 'c' || put.includes(+d.slice(1))) return; put.push(+d.slice(1)); sfx.card(); drawC();
      if (put.length < n) return;
      if (put.map(i => C[i][0]).join('') === zhOf(q)) { lock = true; setTimeout(() => end(true), 450); return; }
      hint = true; lock = true; $('.slots').classList.add('bad'); sfx.no();
      setTimeout(() => { lock = false; if (!$('.slots')) return; if (!--tries) return end(false); $('.slots').classList.remove('bad'); let m = 0; while (C[put[m]][0] === need[m]) m++; put = put.slice(0, m); drawC(); $('#ctip').textContent = m ? '맞은 데까지 남겨 두었어요. 한 번 더!' : '첫 덩어리부터 다시, 한 번 더!'; }, 600);
    }); drawC();
  }
  drawT(); if (mute) $('.ask').insertAdjacentHTML('afterend', '<p class="tip">이 기기에는 중국어 목소리가 없어서 글자를 보여 드려요.</p>');
  setTimeout(() => { if (!veil.hidden && $('.spk.q')) say(sound, vA, $('.spk.q')); }, 250);
}

/* ---------- 끝나고: 다섯 마디와 남은 씨앗 ---------- */
function finish(p, L) {
  G.over = true; G.busy = false; draw(); const me = st.mode === 'duo' || p === 'b'; if (p) $(p === 'b' ? '#pB' : '#pW').classList.add('on');
  if (L) L.forEach(([r, c]) => cell(r, c).classList.add('win'));
  if (p) { face(p, 'happy'); face(p === 'b' ? 'w' : 'b', 'sad'); }
  speak(p ? '五子连珠！' : '和棋！', p ? `${nameOf(p)} 승리!` : '비겼어요.');
  if (me && p) { sfx.win(); if (st.mode === 'panda') { st.win++; save(); } } else sfx.no(); if (bgm) bgm.pause();
  const id = gameNo; setTimeout(() => { if (id === gameNo) result(p, L); }, 1700);
}
function seedsLeft() { const m = new Map(); G.log.forEach(x => x.ok ? m.delete(key(x.q)) : m.set(key(x.q), x.q)); return [...m.values()]; }
function result(p, L) {
  const me = p && (st.mode === 'duo' || p === 'b'), left = seedsLeft(), ok = [...new Map(G.log.filter(x => x.ok).map(x => [key(x.q), x.q])).values()];
  const mine = me ? L.slice(0, 9).map(([r, c]) => [G.bd[r][c].q, G.bd[r][c].p + (G.bd[r][c].gold ? 'g' : '')]) : ok.map(q => [q, G.log.some(x => x.gold && key(x.q) === key(q)) ? 'bg' : 'b']);
  const gold = G.bd.flat().filter(v => v && v.gold).length;
  const title = !p ? '비겼어요!' : st.mode === 'duo' ? `${nameOf(p)} 승리!` : me ? '이겼어요!' : '이번엔 곤곤이 이겼어요';
  open(`<div class="res"><img src="img/${p === 'w' ? 'panda' : 'deongi'}-happy.webp" alt=""><div><h2 style="margin:0;text-align:left">${title}</h2><p>${me ? '다섯 돌에 담긴 다섯 마디예요.' : '이번 판에서 익힌 말이에요.'}</p></div></div>
    <div class="stat"><div><img src="img/b.webp" alt=""><b>${ok.length}</b>익힌 말</div><div><img src="img/bg.webp" alt=""><b>${gold}</b>황금 돌</div><div><img src="img/sb.webp" alt=""><b>${left.length}</b>남은 씨앗</div></div>
    ${mine.map(([q, s]) => `<div class="five"><img src="img/${s}.webp" alt=""><div><small ${isPair(q) ? 'class="py"' : 'lang="zh-CN"'}>${esc(isPair(q) ? q.py : q.cnA)}</small>${zh(zhOf(q))}<small>${esc(koOf(q))}</small></div>${spkBtn(zhOf(q))}</div>`).join('') || '<p class="tip">다음 판에는 하나부터 맞혀 봐요.</p>'}
    <p class="tip">${mine.length ? '하나씩 듣고 소리 내어 말해 보세요.' : ''}</p>
    ${left.length ? `<button type="button" class="btn big green" data-do="seed">남은 씨앗 ${left.length}개 키우기</button>` : ''}
    <div class="btns"><button type="button" class="btn sub" data-do="home">처음으로</button><button type="button" class="btn" data-do="again">한 판 더</button></div>`,
    d => { close(); if (d === 'seed') grow(left, () => result(p, L)); else if (d === 'home') { gameNo++; show(false); } else { newGame(); music('main'); } });
}
function grow(list, end) {                                // 틀린 말은 맞힐 때까지 뒤에서 다시
  const all = list.length; let L = [...list];
  const step = () => { if (!L.length) { sfx.win(); open(`<div class="res"><img src="img/deongi-happy.webp" alt=""><div>${zh('全都发芽了！')}<p>씨앗이 모두 싹텄어요!</p></div></div><button type="button" class="btn big" data-do="ok">좋아요</button>`, () => { close(); end(); }); return; }
    const q = L.shift(); quiz(q, { title: `씨앗 키우기 ${all - L.length} / ${all}`, okText: '싹이 텄어요!', noText: '조금 뒤에 다시' }, r => { G.log.push({ q, ok: r.ok }); mark(q, r.ok); if (!r.ok) L.push(q); step(); }); };
  step();
}

/* ---------- 단추 ---------- */
$('#start').onclick = () => { wake(); const go = () => { show(true); newGame(); }; st.seen ? go() : rules(go); };
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return; const a = b.dataset.act;
  if (a === 'rules') rules(); if (a === 'music') { st.music = !st.music; save(); drawMusic(); music(bgmName || 'lobby'); }
  if (a === 'voice' && jv()) jv().open();
  if (a === 'home') { const f = () => { gameNo++; show(false); }; G.over || !G.hist.length ? f() : confirmBox('이 판을 그만두고<br>처음으로 갈까요?', '처음으로', f); }
});
addEventListener('pointerdown', () => { wake(); if (!bgmName) music('lobby'); }, { capture: true });
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (bgm) bgm.pause(); hush(); } else if (bgm && !(G && G.over && !$('#game').hidden)) bgm.play().catch(() => {}); });
/* 공용 음성이 준비되면 「목소리 고르기」가 나타남 */
let vs = false; const voiceOn = () => { if (vs || !jv() || !jv().ready) return; vs = true; jv().ready.then(() => { $$('[data-act=voice]').forEach(b => b.hidden = !jv().size); if (G) ready(G.deck.slice(0, 5)); }); };
const jvTag = $('script[src*="jindam-voice"]'); if (jvTag) jvTag.addEventListener('load', voiceOn); voiceOn();
drawLobby();
}
