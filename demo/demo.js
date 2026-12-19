// Демо-бот Marshall Clean 3.2. Виртуальные сделки по живым ценам фьючерсов Bitget, без биржевого счета и без реальных денег.
const fs = require('fs');
const S = require('./strat.js');
const cfg = JSON.parse(fs.readFileSync('config.json', 'utf8'));
const FILE = 'demo.json';
const API = 'https://api.bitget.com/api/v2/mix/market/', GR = { '1m': '1m', '5m': '5m', '1h': '1H', '4h': '4H', '1d': '1Dutc' };
const TOKEN = process.env.TELEGRAM_BOT_TOKEN || '', CHAT = process.env.DEMO_CHAT_ID || cfg.chat;
const now = () => Date.now();
const sleep = ms => new Promise(r => setTimeout(r, ms));

let st;
try { st = JSON.parse(fs.readFileSync(FILE, 'utf8')); }
catch (e) {
  if (fs.existsSync(FILE)) throw e; // испорченный журнал не затираем
  st = { started: now(), balance: cfg.startBalance, peak: cfg.startBalance, maxDD: 0, open: [], closed: [], skipped: [], all: [], allDone: { n: 0, win: 0, r: 0 }, seen: {}, report: '' };
}

let slot = 0;
async function get(path) {
  let err = '';
  for (let k = 0; k < 5; k++) {
    slot = Math.max(slot, now()) + 70; await sleep(slot - now() > 0 ? slot - now() : 0); // не больше 15 запросов в секунду
    try {
      const r = await fetch(API + path), j = await r.json().catch(() => ({}));
      if (r.ok && j.code === '00000') return j.data || [];
      err = r.status + ' ' + (j.msg || ''); await sleep(r.status === 429 ? 2000 : 600);
    } catch (e) { err = e.message; await sleep(1000); }
  }
  throw new Error('Bitget: ' + err + ' ' + path);
}
// свечи с t0 по t1, закрытые
async function candles(sym, tf, t0, t1) {
  const ms = S.MS[tf], jobs = [], edge = now() - { '1m': 25, '5m': 25, '1h': 38, '4h': 200, '1d': 0 }[tf] * 864e5;
  for (let t = t0; t < t1;) {
    // свежее берем большими порциями, старое из архива; края с запасом, лишнее отсекаем ниже
    const old = t < edge, to = Math.min(t + Math.min((old ? 190 : 990) * ms, 80 * 864e5), t1);
    jobs.push(get(`${old ? 'history-candles' : 'candles'}?symbol=${sym}USDT&productType=usdt-futures&granularity=${GR[tf]}&startTime=${t - ms}&endTime=${to + ms}&limit=${old ? 200 : 1000}`));
    t = to;
  }
  const m = new Map();
  for (const a of await Promise.all(jobs)) for (const c of a) if (+c[0] >= t0 && +c[0] < t1 && +c[0] + ms <= now()) m.set(+c[0], c);
  return [...m.keys()].sort((a, b) => a - b).map(k => m.get(k).slice(0, 5).map(Number));
}
// последние n закрытых свечей
async function bars(sym, tf, n) {
  const ms = S.MS[tf], end = Math.floor(now() / ms) * ms, a = await candles(sym, tf, end - n * ms, end), o = {};
  'TOHLC'.split('').forEach((k, z) => { o[k] = Float64Array.from(a, c => c[z]); });
  return o;
}
async function pool(list, n, fn) { let i = 0; await Promise.all(Array.from({ length: n }, async () => { while (i < list.length) await fn(list[i++]); })); }

const px = p => { const a = Math.abs(p); return Number(p).toFixed(a >= 1000 ? 2 : a >= 1 ? 4 : a >= 0.01 ? 5 : 8); };
const sg = (x, d = 2) => (x >= 0 ? '+' : '-') + Math.abs(x).toFixed(d);
const bkk = t => new Date(t + 252e5).toISOString().slice(0, 16).replace('T', ' ');
async function say(text) {
  if (!TOKEN || !CHAT) { console.log('[без Telegram]\n' + text + '\n'); return; }
  for (let k = 0; k < 3; k++) {
    try {
      const r = await fetch(`https://api.telegram.org/bot${TOKEN}/sendMessage`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ chat_id: CHAT, text, parse_mode: 'HTML', disable_web_page_preview: true }) });
      const j = await r.json().catch(() => ({})); if (j.ok) return;
      console.log('Telegram:', j.description); await sleep((j.parameters && j.parameters.retry_after || 3) * 1000);
    } catch (e) { console.log('Telegram:', e.message); await sleep(3000); }
  }
}

const msgs = [];
// 1. Открытые позиции: минутные свечи с момента последней проверки, при споре внутри минуты считаем стоп
async function manage(p, done_) {
  const end = Math.floor(now() / 6e4) * 6e4;
  while (p.checked < end) {
    const to = Math.min(p.checked + 1000 * 6e4, end);
    for (const c of await candles(p.s, '1m', p.checked, to)) {
      const hi = c[2], lo = c[3], hs = p.d === 1 ? lo <= p.sl : hi >= p.sl, ht = p.d === 1 ? hi >= p.tp : lo <= p.tp;
      p.checked = c[0] + 6e4;
      if (hs || ht) { (done_ || close)(p, hs ? p.sl * (1 - p.d * cfg.stopSlipPct / 100) : p.tp, c[0] + 6e4, hs ? 'стоп' : 'тейк'); return; }
    }
    p.checked = to;
  }
}
function close(p, x, t, why) {
  const f = cfg.feePct / 100, pnl = (x - p.e) * p.d * p.qty - (x + p.e) * p.qty * f;
  st.balance += pnl; st.peak = Math.max(st.peak, st.balance); st.maxDD = Math.max(st.maxDD, (st.peak - st.balance) / st.peak * 100);
  const c = { s: p.s, d: p.d, t0: p.t, t1: t, e: p.e, x, sl: p.sl, tp: p.tp, pnl: +pnl.toFixed(2), r: +(pnl / p.risk).toFixed(2), why };
  st.open = st.open.filter(q => q !== p); st.closed.push(c);
  msgs.push(`🧪 <b>ДЕМО</b> · ${why === 'тейк' ? '✅ Тейк' : '❌ Стоп'} · <b>${p.s}/USDT</b> ${p.d === 1 ? 'LONG' : 'SHORT'}\n\nВход: <code>${px(p.e)}</code>\nВыход: <code>${px(x)}</code>\nИтог: <b>${sg(pnl)} USDT</b> (${sg(c.r)}R)\nСчёт: ${st.balance.toFixed(2)} USDT`);
}
// 2. Новый сигнал: вход по текущей цене, стоп и тейк из сигнала
async function signal(s, x) {
  const e = +(await get(`ticker?symbol=${s}USDT&productType=usdt-futures`))[0].lastPr;
  const ok = (e - x.sl) * x.d > 0 && (x.tp - e) * x.d > 0;
  if (ok) st.all.push({ s, d: x.d, e, sl: x.sl, tp: x.tp, checked: Math.ceil(now() / 6e4) * 6e4 });
  const skip = why => { st.skipped.push({ s, d: x.d, t: x.t, why }); if (st.skipped.length > 200) st.skipped.shift(); console.log('пропуск', s, why); };
  if (st.open.filter(p => p.s === s).length >= cfg.maxPerCoin) return skip('по монете уже позиций: ' + cfg.maxPerCoin);
  if (st.open.length >= cfg.maxOpen) return skip('занято позиций: ' + cfg.maxOpen);
  if (!ok) return skip('цена уже за стопом или тейком');
  const risk = st.balance * cfg.riskPct / 100, qty = Math.min(risk / Math.abs(e - x.sl), st.balance * cfg.maxLeverage / e), t = now();
  st.open.push({ s, d: x.d, t, e, sl: x.sl, tp: x.tp, qty, risk: qty * Math.abs(e - x.sl), checked: Math.ceil(t / 6e4) * 6e4 });
  msgs.push(`🧪 <b>ДЕМО</b> · ${x.d === 1 ? '🟢 LONG' : '🔴 SHORT'} · <b>${s}/USDT</b> · 5м\n\nВход: <code>${px(e)}</code>\nСтоп: <code>${px(x.sl)}</code> (${(Math.abs(e - x.sl) / e * 100).toFixed(2)}%)\nТейк: <code>${px(x.tp)}</code>\nРиск: ${cfg.riskPct}% счёта\nОткрыто позиций: ${st.open.length} из ${cfg.maxOpen}\n\n<i>Виртуальная сделка, реальных денег нет.</i>`);
}
// все сигналы без лимита позиций: только счет в R
function closeAll(p, x) {
  const f = cfg.feePct / 100, q = ((x - p.e) * p.d - (x + p.e) * f) / Math.abs(p.e - p.sl);
  st.all = st.all.filter(v => v !== p); st.allDone.n++; st.allDone.win += q > 0 ? 1 : 0; st.allDone.r = +(st.allDone.r + q).toFixed(3);
}
function part(a) { const w = a.filter(c => c.pnl > 0).length, r = a.reduce((v, c) => v + c.r, 0); return a.length ? `${a.length}, в плюс ${w} (${Math.round(100 * w / a.length)}%), ${sg(r, 1)}R, ${sg(a.reduce((v, c) => v + c.pnl, 0))} USDT` : 'не было'; }
function report() {
  const b = new Date(now() + 252e5), day = b.toISOString().slice(0, 10);
  if (b.getUTCHours() < cfg.reportHourBkk || st.report === day) return;
  if (!st.report && now() - st.started < 36e5) { st.report = day; return; }
  st.report = day;
  const since = h => st.closed.filter(c => c.t1 > now() - h * 36e5);
  msgs.push(`🧪 <b>ДЕМО 3.2: итог на ${day}</b>\n\nСделок за сутки: ${part(since(24))}\n${b.getUTCDay() === 1 ? 'За неделю: ' + part(since(168)) + '\n' : ''}С начала теста: ${part(st.closed)}\nОткрыто сейчас: ${st.open.length}${st.open.length ? ' (' + st.open.map(p => p.s + (p.d === 1 ? ' LONG' : ' SHORT')).join(', ') + ')' : ''}\n\nСчёт: <b>${st.balance.toFixed(2)} USDT</b> (${sg((st.balance / cfg.startBalance - 1) * 100)}%)\nМаксимальная просадка: ${st.maxDD.toFixed(1)}%\nВсе сигналы без лимита: ${st.allDone.n ? `${st.allDone.n}, в плюс ${Math.round(100 * st.allDone.win / st.allDone.n)}%, ${sg(st.allDone.r, 1)}R` : 'пока нет'}`);
}

// проверка данных: сигналы за последние 15 дней
async function check() {
  const [btcD, btc4] = await Promise.all([bars('BTC', '1d', 360), bars('BTC', '4h', 540)]);
  console.log('BTC свечей: день', btcD.T.length, '4ч', btc4.T.length);
  for (const s of cfg.symbols) try {
    const [h1, h4, m5] = await Promise.all([bars(s, '1h', 1980), bars(s, '4h', 540), bars(s, '5m', 8000)]);
    const e = S.entries(m5, h1, h4, btc4, S.windows(h1, h4, btcD)).filter(x => x.t > now() - 15 * 864e5);
    const gap = (o, ms) => { let g = 0; for (let i = 1; i < o.T.length; i++) if (o.T[i] - o.T[i - 1] !== ms) g++; return g; };
    console.log(s, h1.T.length, h4.T.length, m5.T.length, 'дыр', gap(h1, 36e5) + gap(h4, 144e5) + gap(m5, 3e5), 'до', bkk(m5.T[m5.T.length - 1] + 3e5).slice(11), e.map(x => bkk(x.t - 144e5).slice(5) + (x.d > 0 ? 'L' : 'S') + px(x.e)).join(' '));
  } catch (e) { console.log(s, e.message); }
}
async function main() {
  if (process.env.TEST_MESSAGE === 'true') await check();
  for (const p of st.open.slice()) { try { await manage(p); } catch (e) { console.log(p.s, e.message); } }
  for (const p of st.all.slice()) { try { await manage(p, closeAll); } catch (e) { console.log(p.s, e.message); } }
  const [btcD, btc4] = await Promise.all([bars('BTC', '1d', 360), bars('BTC', '4h', 540)]);
  const found = []; let active = 0, fail = 0;
  await pool(cfg.symbols, 5, async s => {
    try {
      const [h1, h4] = await Promise.all([bars(s, '1h', 1980), bars(s, '4h', 540)]);
      if (h1.T.length < 500 || h4.T.length < 250) return;
      const win = S.windows(h1, h4, btcD).filter(w => w.from <= now() && w.to > now() - 36e5);
      if (!win.length) return;
      active++;
      for (const x of S.entries(await bars(s, '5m', 4000), h1, h4, btc4, win)) {
        const t = x.t + S.MS['5m'];
        if (x.t <= (st.seen[s] || 0)) continue;
        if (t < st.started) continue;
        st.seen[s] = x.t;
        if (now() - t > cfg.maxDelayMin * 6e4) { st.skipped.push({ s, d: x.d, t: x.t, why: 'бот опоздал' }); continue; }
        found.push([s, x]);
      }
    } catch (e) { fail++; console.log(s, e.message); }
  });
  found.sort((a, b) => a[1].t - b[1].t);
  for (const [s, x] of found) { try { await signal(s, x); } catch (e) { console.log(s, e.message); } }
  report();
  st.last = now();
  fs.writeFileSync(FILE, JSON.stringify(st, null, 1) + '\n');
  console.log(`монет со сделкой 1h: ${active}, сигналов: ${found.length}, открыто: ${st.open.length}, счёт: ${st.balance.toFixed(2)}, ошибок: ${fail}`);
  if (process.env.TEST_MESSAGE === 'true') await say('🧪 Демо-бот Marshall 3.2 подключён. Сюда будут приходить виртуальные сделки и итог каждый день в 9 утра по Бангкоку.');
  for (const m of msgs) { await say(m); await sleep(1500); }
  if (fail > cfg.symbols.length / 2) process.exitCode = 1;
}
main().catch(e => { console.error(e); process.exit(1); });
