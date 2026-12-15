// Marshall Trade — сканер сигналов (сетапы и объёмные ордер-блоки)
// Запускается GitHub Actions каждые 5 минут. Токен бота берётся из секрета TELEGRAM_BOT_TOKEN.
var fs = require("fs");
var engine = require("./engine.js");
var cfg = JSON.parse(fs.readFileSync("config.json", "utf8"));
var STATE_FILE = "state.json";
var state = {};
try { state = JSON.parse(fs.readFileSync(STATE_FILE, "utf8")); } catch (e) {}

var TOKEN = process.env.TELEGRAM_BOT_TOKEN || "";
var TEST = process.env.TEST_MESSAGE === "true";
var REST = ["https://data-api.binance.vision", "https://api.binance.com", "https://api1.binance.com"];
var TFN = {"1m": "1м", "5m": "5м", "15m": "15м", "1h": "1ч", "4h": "4ч"};
var TFMS = {"1m": 6e4, "5m": 3e5, "15m": 9e5, "1h": 36e5, "4h": 144e5};

function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

async function getJSON(path) {
  for (var i = 0; i < REST.length; i++) {
    try {
      var r = await fetch(REST[i] + path);
      if (r.ok) return await r.json();
      console.log("HTTP " + r.status + " " + REST[i]);
    } catch (e) { console.log("ERR " + REST[i] + " " + e.message); }
  }
  throw new Error("binance unavailable: " + path);
}

async function klines(sym, tf) {
  var q = "/api/v3/klines?symbol=" + sym + "&interval=" + tf + "&limit=1000";
  var a = await getJSON(q), b = [];
  try { b = await getJSON(q + "&endTime=" + (a[0][0] - 1)); } catch (e) {}
  var now = Date.now();
  return b.concat(a).map(function (k) {
    return {t: k[0], o: +k[1], h: +k[2], l: +k[3], c: +k[4], v: +k[5], ct: k[6]};
  }).filter(function (x) { return x.ct < now; });
}

function dec(p) { return p >= 1000 ? 2 : p >= 1 ? 4 : p >= 0.01 ? 5 : 8; }
function fmt(p, d) { return Number(p).toFixed(d); }
function nice(sym) { return sym.replace(/USDT$/, "/USDT"); }
function tag(sym) { return "#" + sym.replace(/USDT$/, ""); }

function setupMsg(sym, tf, s, risky) {
  var d = dec(s.entry), long = s.dir === 1;
  return (risky ? "⚠️ <b>HIGH RISK</b> · " : "") + (long ? "🟢 <b>LONG</b>" : "🔴 <b>SHORT</b>") + " · <b>" + nice(sym) + "</b> · " + TFN[tf] + "\n\n" +
    "Вход: <code>" + fmt(s.entry, d) + "</code> (лимит, середина ордер-блока)\n" +
    "Стоп: <code>" + fmt(s.sl, d) + "</code>\n" +
    "TP1 (1.5R): <code>" + fmt(s.tp1, d) + "</code>\n" +
    "TP2 (3R): <code>" + fmt(s.tp2, d) + "</code>\n" +
    (isFinite(s.ratio) ? "Объём блока: x" + s.ratio.toFixed(1) + " от среднего\n" : "") +
    "\n📈 <a href=\"" + cfg.appLink + "\">Открыть график Marshall</a>\n" +
    tag(sym) + " #" + TFN[tf] + " #" + (long ? "LONG" : "SHORT") + (risky ? " #HighRisk" : "") + "\n\n" +
    (risky ? "<i>Младший таймфрейм 5м: высокий риск, сетап быстро отрабатывает или ломается.</i>\n" : "") +
"<i>Инструмент анализа, не финансовый совет. Риск на сделку — не больше 1% депозита.</i>";
}

function volumeMsg(sym, tf, ev, risky) {
  var d = dec(ev.top);
  return (risky ? "⚠️ <b>HIGH RISK</b> · " : "") + "📊 <b>Объём</b> · <b>" + nice(sym) + "</b> · " + TFN[tf] + "\n\n" +
    (ev.bull ? "🟢 Бычий" : "🔴 Медвежий") + " объёмный ордер-блок\n" +
    "Зона: <code>" + fmt(ev.btm, d) + " – " + fmt(ev.top, d) + "</code>\n" +
    (isFinite(ev.ratio) ? "Объём: x" + ev.ratio.toFixed(1) + " от среднего\n" : "") +
    "\n📈 <a href=\"" + cfg.appLink + "\">Открыть график Marshall</a>\n" +
    tag(sym) + " #" + TFN[tf] + (risky ? " #HighRisk" : "") +
    (risky ? "\n\n<i>Младший таймфрейм: зона быстро отрабатывает или ломается. Высокий риск, только для опытных.</i>" : "");
}

async function send(chat, text) {
  if (!TOKEN || !chat) { console.log("[dry-run] " + chat + "\n" + text + "\n"); return; }
  for (var attempt = 0; attempt < 3; attempt++) {
    var r = await fetch("https://api.telegram.org/bot" + TOKEN + "/sendMessage", {
      method: "POST", headers: {"Content-Type": "application/json"},
      body: JSON.stringify({chat_id: chat, text: text, parse_mode: "HTML", disable_web_page_preview: true})
    });
    var j = await r.json().catch(function () { return {}; });
    if (j.ok) return;
    console.log("Telegram error: " + JSON.stringify(j));
    var wait = j.parameters && j.parameters.retry_after ? j.parameters.retry_after * 1000 + 500 : 3000;
    await sleep(wait);
  }
}

async function main() {
  if (TEST) {
    await send(cfg.setupsChat, "✅ Marshall сигнальный бот подключён. Сюда будут приходить новые сетапы (LONG / SHORT) на 15м, 1ч и 4ч.");
    await send(cfg.volumeChat, "✅ Marshall сигнальный бот подключён. Сюда будут приходить новые объёмные ордер-блоки на 15м, 1ч и 4ч.");
  }
  var tfs = cfg.timeframes.slice(), volOnly = {};
  var fiveOn = Array.isArray(cfg.volOnlyTimeframes) && (!cfg.fiveMinUntil || Date.now() < Date.parse(cfg.fiveMinUntil));
  if (fiveOn) cfg.volOnlyTimeframes.forEach(function (t) { tfs.push(t); volOnly[t] = true; });
  var setupsQ = [], volQ = [], riskQ = [];
  for (var i = 0; i < cfg.symbols.length; i++) {
    for (var k = 0; k < tfs.length; k++) {
      var sym = cfg.symbols[i], tf = tfs[k], key = sym + "_" + tf;
      try {
        var B = await klines(sym, tf);
        if (B.length < 300) { console.log(key + ": мало данных"); continue; }
        var lastT = B[B.length - 1].t;
        var prev = state[key];
        if (prev === undefined) { state[key] = lastT; console.log(key + ": инициализация"); continue; }
        if (lastT <= prev) continue;
        var from = Math.max(prev, lastT - 10 * TFMS[tf]);
        var R = engine.computeSMC(B);
        if (volOnly[tf]) {
          if (cfg.fiveMinSetups) R.created.forEach(function (s) { if (B[s.created].t > from) setupsQ.push(setupMsg(sym, tf, s, true)); });
          R.events.forEach(function (ev) {
            if (B[ev.b].t > from && isFinite(ev.ratio) && ev.ratio >= (cfg.volMin5m || 2)) riskQ.push({r: ev.ratio, text: volumeMsg(sym, tf, ev, true)});
          });
        } else {
          R.created.forEach(function (s) { if (B[s.created].t > from) setupsQ.push(setupMsg(sym, tf, s)); });
          R.events.forEach(function (ev) {
            if (B[ev.b].t > from && (!isFinite(ev.ratio) || ev.ratio >= cfg.volMin)) volQ.push(volumeMsg(sym, tf, ev, false));
          });
        }
        state[key] = lastT;
      } catch (e) { console.log(key + ": " + e.message); }
    }
  }
  riskQ.sort(function (x, y) { return y.r - x.r; });
  var riskFound = riskQ.length;
  riskQ = riskQ.slice(0, cfg.max5mPerRun || 3);
  console.log("Сетапов: " + setupsQ.length + ", объёмов: " + volQ.length + ", 5м high risk: " + riskQ.length + " из " + riskFound + (fiveOn ? "" : " (5м выключен)"));
  for (var a = 0; a < setupsQ.length; a++) { await send(cfg.setupsChat, setupsQ[a]); await sleep(3100); }
  for (var b = 0; b < volQ.length; b++) { await send(cfg.volumeChat, volQ[b]); await sleep(3100); }
  for (var c = 0; c < riskQ.length; c++) { await send(cfg.volumeChat, riskQ[c].text); await sleep(3100); }
  fs.writeFileSync(STATE_FILE, JSON.stringify(state, null, 1) + "\n");
}

main().catch(function (e) { console.error(e); process.exit(1); });
