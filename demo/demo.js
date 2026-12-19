// Демо-бот Marshall Clean 3.2. Виртуальные сделки по живым ценам Binance (спот), без биржевого счета и без реальных денег.
const fs = require('fs');
const S = require('./strat.js');
const cfg = JSON.parse(fs.readFileSync('config.json', 'utf8'));
const FILE = 'demo.json';
const REST = ['https://data-api.binance.vision', 'https://api.binance.com', 'https://api1.binance.com'];
const TOKEN = process.env.TELEGRAM_BOT_TOKEN || '', CHAT = process.env.DEMO_CHAT_ID || cfg.chat;
const now = () => Date.now();
const sleep = ms => new Promise(r => setTimeout(r, ms));

let st;
try { st = JSON.parse(fs.readFileSync(FILE, 'utf8')); }
catch (e) {
  if (fs.existsSync(FILE)) throw e; // испорченный журнал не затираем
  st = { started: now(), balance: cfg.startBalance, peak: cfg.startBalance, maxDD: 0, open: [], closed: [], skipped: [], all: [], allDone: { n: 0, win: 0, r: 0 }, seen: {}, report: '' };
}

async function get(path) {
  for (let k = 0; k < 2; k++) for (const h of REST) {
    try { const r = await fetch(h + path); if (r.ok) return await r.json(); console.log('HTTP', r.status, h); } catch (e) { console.log('ERR', h, e.message); }
  }
  throw new Error('Binance недоступен: ' + path);
}
// последние n закрытых свечей
async function bars(sym, tf, n) {
  const ms = S.MS[tf], end = Math.floor(now() / ms) * ms, jobs = [];
  for (let t = end - n * ms; t < end; t += 1000 * ms) jobs.push(get(`/api/v3/klines?symbol=${sym}USDT&interval=${tf}&startTime=${t}&endTime=${Math.min(t + 1000 * ms, end) - 1}&limit=1000`));
  const m = new Map();
  for (const a of await Promise.all(jobs)) for (const c of a) if (c[0] + ms <= now()) m.set(c[0], c);
  const ks = [...m.keys()].sort((a, b) => a - b), o = {};
  'TOHLC'.split('').forEach((k, z) => { o[k] = Float64Array.from(ks, t => +m.get(t)[z]); });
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
  for (;;) {
    const k = await get(`/api/v3/klines?symbol=${p.s}USDT&interval=1m&startTime=${p.checked}&limit=1000`);
    const done = k.filter(c => c[0] >= p.checked && c[0] + 6e4 <= now());
    for (const c of done) {
      const hi = +c[2], lo = +c[3], hs = p.d === 1 ? lo <= p.sl : hi >= p.sl, ht = p.d === 1 ? hi >= p.tp : lo <= p.tp;
      p.checked = c[0] + 6e4;
      if (hs || ht) { (done_ || close)(p, hs ? p.sl * (1 - p.d * cfg.stopSlipPct / 100) : p.tp, c[0] + 6e4, hs ? 'стоп' : 'тейк'); return; }
    }
    if (done.length < 1000) return;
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
  const e = +(await get(`/api/v3/ticker/price?symbol=${s}USDT`)).price;
  const ok = (e - x.sl) * x.d > 0 && (x.tp - e) * x.d > 0;
  if (ok) st.all.push({ s, d: x.d, e, sl: x.sl, tp: x.tp, checked: Math.ceil(now() / 6e4) * 6e4 });
  const skip = why => { st.skipped.push({ s, d: x.d, t: x.t, why }); if (st.skipped.length > 200) st.skipped.shift(); console.log('пропуск', s, why); };
  if (st.open.filter(p => p.s === s).length >= cfg.maxPerCoin) return skip('по монете уже позиций: ' + cfg.maxPerCoin);
  if (st.open.length >= cfg.maxOpen) return skip('занято позиций: ' + cfg.maxOpen);
  if (!ok) return skip('цена уже за стопом или тейком');
  const risk = st.balance * cfg.riskPct / 100, qty = Math.min(risk / Math.abs(e - x.sl), st.balance / e), t = now();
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

// какие фьючерсные данные видны с этого сервера
async function probe() {
  const H = { binance: 'https://fapi.binance.com/fapi/v1/klines?symbol=ETHUSDT&interval=5m&limit=2', bybit: 'https://api.bybit.com/v5/market/kline?category=linear&symbol=ETHUSDT&interval=5&limit=2', okx: 'https://www.okx.com/api/v5/market/candles?instId=ETH-USDT-SWAP&bar=5m&limit=2', bitget: 'https://api.bitget.com/api/v2/mix/market/candles?symbol=ETHUSDT&productType=usdt-futures&granularity=5m&limit=2', gate: 'https://api.gateio.ws/api/v4/futures/usdt/candlesticks?contract=ETH_USDT&interval=5m&limit=2' };
  for (const k in H) try { const r = await fetch(H[k]); console.log('фьючерсы', k, r.status, (await r.text()).slice(0, 140)); } catch (e) { console.log('фьючерсы', k, e.message); }
}
async function main() {
  if (process.env.TEST_MESSAGE === 'true') await probe();
  for (const p of st.open.slice()) { try { await manage(p); } catch (e) { console.log(p.s, e.message); } }
  for (const p of st.all.slice()) { try { await manage(p, closeAll); } catch (e) { console.log(p.s, e.message); } }
  const [btcD, btc4] = await Promise.all([bars('BTC', '1d', 1000), bars('BTC', '4h', 1000)]);
  const found = []; let active = 0, fail = 0;
  await pool(cfg.symbols, 5, async s => {
    try {
      const [h1, h4] = await Promise.all([bars(s, '1h', 2000), bars(s, '4h', 1000)]);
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
