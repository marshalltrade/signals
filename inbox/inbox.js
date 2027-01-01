// Marshall Trade: приём личных сообщений боту и ответы из закрытой группы команды.
// Репозиторий и логи публичные: ники, имена и тексты людей сюда не пишем, только количество.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const cfg = JSON.parse(fs.readFileSync(path.join(__dirname, 'config.json'), 'utf8'));
const TOKEN = process.env.TELEGRAM_BOT_TOKEN || '';
let ADMIN = String(process.env.ADMIN_CHAT_ID || cfg.adminChat || '');
const API = (process.env.TG_API || 'https://api.telegram.org') + '/bot' + TOKEN + '/';
const MAX_PER_USER = 5;

const APP = cfg.appUrl, DAY = 864e5;
const T = {
  ru: {
    hello: 'Привет! Это Marshall Trade.\n\nВ приложении живой график с сетапами Marshall Signal, разметка и калькулятор риска. Это бесплатно.\n\nХочешь индикатор на свой TradingView? Пришли сюда свой ник на TradingView, откроем Marshall Signal на 7 дней.\n\nЕсть вопрос? Просто напиши. Отвечает живой человек, поэтому не мгновенно.',
    trial: 'Пробный доступ к Marshall Signal: 7 дней, без карты.\n\nПришли одним сообщением свой ник на TradingView, например: Trader_123\n\nНик виден в TradingView, если нажать на свой профиль.',
    had: 'Пробный период у тебя уже был, он даётся один раз. Чтобы пользоваться дальше, оформи Pro.',
    nick: n => 'Принял ник: ' + n + '\nОткроем доступ и напишем сюда. Если ошибся в нике, пришли правильный.',
    question: 'Сообщение получил, передал команде. Ответ придёт в этот чат.',
    ask: 'Напиши свой вопрос одним сообщением, ответ придёт сюда.',
    pay: 'Marshall Pro: все закрытые индикаторы, любая монета и таймфрейм, помощь с настройкой.\n\nЕсть два срока: месяц и год, за год выходит дешевле. Напиши, какой нужен, и пришли ник на TradingView.\n\nЛично тебе напишут только с аккаунта ' + cfg.support + '. Если пишет кто-то другой от имени Marshall, это мошенник.',
    open: (d, n) => 'Доступ к Marshall Signal открыт' + (n ? ' для ' + n : '') + ', до ' + d + '.\n\nГде найти: TradingView, график, «Индикаторы», раздел «По приглашению» (Invite-only). Если его не видно, обнови страницу.\n\nНачни с 15м или 1ч. Не получается? Напиши сюда.',
    paid: d => 'Оплата получена, спасибо! Pro активен до ' + d + '.\n\nИндикаторы лежат в TradingView: «Индикаторы», раздел «По приглашению» (Invite-only). За 3 дня до конца срока напомню.',
    soonT: d => 'Пробный доступ к Marshall Signal закончится ' + d + '.\n\nЕсли индикатор пригодился, оформи Pro, тогда он не пропадёт с графика. Если что-то не понравилось, напиши, нам это важно.',
    endT: 'Пробный период закончился, доступ к Marshall Signal закрываем.\n\nПродолжить можно с Pro. Приложение и бесплатные индикаторы остаются у тебя.',
    soonP: d => 'Pro активен до ' + d + '. Продли заранее, чтобы индикаторы не пропали с графика.',
    endP: 'Срок Pro закончился. Продлить можно в любой момент, индикаторы вернутся на тот же ник.',
    stop: 'Понял, напоминаний больше не будет. Писать сюда можно как обычно.',
    b: { app: '📈 График и сетапы', trial: '🎁 7 дней бесплатно', pro: '⭐ Что входит в Pro', free: '🧩 Бесплатные индикаторы', base: '📘 Как читать график', ch: '📣 Канал', buy: '⭐ Оформить Pro' }
  },
  en: {
    hello: 'Hi! This is Marshall Trade.\n\nThe app has a live chart with Marshall Signal setups, markup and a risk calculator. It is free (in Russian for now).\n\nWant the indicator on your own TradingView? Send your TradingView username here and we will open Marshall Signal for 7 days.\n\nHave a question? Just type it. A real person answers, so it may take a while.',
    trial: 'Trial access to Marshall Signal: 7 days, no card.\n\nSend your TradingView username in one message, for example: Trader_123',
    had: 'You have already had the trial, it is given once. To keep using it, get Pro.',
    nick: n => 'Got your username: ' + n + '\nWe will open access and write here. If you made a typo, send the right one.',
    question: 'Got your message and passed it to the team. The answer will come to this chat.',
    ask: 'Type your question in one message, the answer will come here.',
    pay: 'Marshall Pro: all closed indicators, any coin and timeframe, help with setup.\n\nThere are two terms: a month and a year, a year costs less. Tell us which one you need and send your TradingView username.\n\nOnly ' + cfg.support + ' will message you personally. Anyone else writing on behalf of Marshall is a scammer.',
    open: (d, n) => 'Access to Marshall Signal is open' + (n ? ' for ' + n : '') + ', until ' + d + '.\n\nWhere to find it: TradingView chart, Indicators, Invite-only scripts. If it is not there, refresh the page.\n\nStart with 15m or 1h. Any trouble? Write here.',
    paid: d => 'Payment received, thank you! Pro is active until ' + d + '.\n\nFind the indicators in TradingView: Indicators, Invite-only scripts. I will remind you 3 days before the end.',
    soonT: d => 'Your Marshall Signal trial ends on ' + d + '.\n\nIf the indicator was useful, get Pro and it stays on your chart. If something was wrong, tell us, it matters.',
    endT: 'The trial is over and access to Marshall Signal is being closed.\n\nYou can go on with Pro. The app and the free indicators stay with you.',
    soonP: d => 'Pro is active until ' + d + '. Renew in advance so the indicators stay on your chart.',
    endP: 'Your Pro has ended. You can renew any time, the indicators come back to the same username.',
    stop: 'Got it, no more reminders. You can still write here as usual.',
    b: { app: '📈 Live chart', trial: '🎁 7 days free', pro: '⭐ What is in Pro', free: '🧩 Free indicators', base: '📘 How to read it', ch: '📣 Channel', buy: '⭐ Get Pro' }
  }
};
// Кнопки открывают нужный экран приложения сразу, боту для этого просыпаться не надо
const web = (text, tab) => ({ text, web_app: { url: APP + (tab ? '?tab=' + tab : '') } });
const kb = {
  menu: L => ({ inline_keyboard: [[web(L.b.app)], [web(L.b.trial, 'pro'), web(L.b.free, 'ind')], [web(L.b.base, 'base'), { text: L.b.ch, url: cfg.channel }]] }),
  buy: L => ({ inline_keyboard: [[{ text: L.b.buy, url: 'https://t.me/MarshallTradeBot?start=pay' }], [web(L.b.pro, 'pro')]] }),
  pay: L => ({ inline_keyboard: [[web(L.b.pro, 'pro')]] })
};

// Сроки доступа. Репозиторий публичный, поэтому файл зашифрован ключом из токена бота.
// Если токен сменить, файл не прочитается: его надо удалить и завести сроки заново.
const SFILE = process.env.STATE_FILE || path.join(__dirname, 'access.enc');
const key = () => crypto.scryptSync(TOKEN, 'marshall-access', 32);
function loadState() {
  if (!fs.existsSync(SFILE)) return {};
  const b = Buffer.from(fs.readFileSync(SFILE, 'utf8'), 'base64');
  const d = crypto.createDecipheriv('aes-256-gcm', key(), b.subarray(0, 12)); d.setAuthTag(b.subarray(12, 28));
  return JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString());
}
function saveState() {
  const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', key(), iv);
  const e = Buffer.concat([c.update(JSON.stringify(st)), c.final()]);
  fs.writeFileSync(SFILE, Buffer.concat([iv, c.getAuthTag(), e]).toString('base64') + '\n');
}
let st = {};
const date = (t, l) => new Date(t + 7 * 36e5).toLocaleDateString(l === 'ru' ? 'ru-RU' : 'en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const lang = u => (/^(ru|uk|be|kk)/.test(u.language_code || '') ? 'ru' : 'en');

async function call(method, body) {
  for (let i = 0; i < 3; i++) {
    let j;
    try {
      const r = await fetch(API + method, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
      j = await r.json();
    } catch (e) { // разовый обрыв связи: пробуем ещё
      if (i === 2) throw e;
      await new Promise(f => setTimeout(f, 2000 * (i + 1)));
      continue;
    }
    if (j.ok) return j.result;
    if (j.error_code === 429) { await new Promise(f => setTimeout(f, (j.parameters.retry_after || 1) * 1000)); continue; }
    throw Object.assign(new Error(method + ': ' + j.error_code), { code: j.error_code, moved: j.parameters && j.parameters.migrate_to_chat_id });
  }
  throw new Error(method + ': too many retries');
}
const say = (chat, text, extra) => call('sendMessage', { chat_id: chat, text, disable_web_page_preview: true, ...extra });

// Ник: ссылка на профиль TradingView или одно слово латиницей, где есть цифра, _ или заглавная буква, либо после слов "ник"/"nick"
function findNick(text) {
  const t = text.trim();
  let m = t.match(/tradingview\.com\/u\/([A-Za-z0-9_.-]{2,40})/i);
  if (m) return m[1];
  m = t.match(/(?:ник|nick(?:name)?|username)\s*[:\-]?\s*@?([A-Za-z0-9_.-]{3,40})\s*$/i);
  if (m) return m[1];
  m = t.match(/^@?([A-Za-z0-9_.-]{3,40})$/);
  if (m && /[0-9_A-Z]/.test(m[1]) && !/^(hi|hello|hey|yes|no|ok|okay|thanks|thank|start|help|trial)$/i.test(m[1])) return m[1];
  return null;
}

async function fromUser(m) {
  const u = m.from, l = lang(u), L = T[l], text = m.text || '', me = st[u.id] || {};
  const cmd = (text.match(/^\/(\w+)(?:@\w+)?(?:\s+(\w+))?/) || []).slice(1);
  const act = cmd[0] === 'start' ? cmd[1] || 'start' : cmd[0];
  const who = '<a href="tg://user?id=' + u.id + '">' + esc([u.first_name, u.last_name].filter(Boolean).join(' ') || 'без имени') + '</a>' + (u.username ? ' (@' + esc(u.username) + ')' : '');
  const card = (head, body) => say(ADMIN, head + '\nОт: ' + who + ', язык ' + esc(u.language_code || '?') + (me.nick ? '\nНик раньше: <code>' + esc(me.nick) + '</code>' : '') + (body || '') + '\nid:' + u.id, { parse_mode: 'HTML' });
  const how = '\n\nОтветь на это сообщение, и ответ уйдёт человеку.\nОткрыл пробный: ответь «открыл». Получил оплату: ответь «оплатил 1» (число месяцев).';
  if (act === 'trial') return me.trial ? say(m.chat.id, L.had, { reply_markup: kb.buy(L) }) : say(m.chat.id, L.trial);
  if (act === 'pay') { await card('💳 Хочет оформить Pro', how); return say(m.chat.id, L.pay, { reply_markup: kb.pay(L) }); }
  if (act === 'question' || act === 'paysupport') return say(m.chat.id, L.ask);
  if (act === 'stop') { st[u.id] = { ...me, mute: true }; saveState(); return say(m.chat.id, L.stop); }
  if (act) return say(m.chat.id, L.hello, { reply_markup: kb.menu(L) });
  const nick = text ? findNick(text) : null;
  if (nick) {
    await card((me.trial ? '🟡 Прислал ник, пробный уже был' : '🟢 Заявка на доступ') + '\nНик TradingView: <code>' + esc(nick) + '</code>', how);
    st[u.id] = { ...me, nick, l }; saveState();
    const active = me.paid > Date.now() || me.trial > Date.now();
    return me.trial && !active ? say(m.chat.id, L.had, { reply_markup: kb.buy(L) }) : say(m.chat.id, L.nick(nick));
  }
  await card('💬 Сообщение', (text ? '\n\n' + esc(text.slice(0, 3000)) : '') + how);
  if (!text) await call('copyMessage', { chat_id: ADMIN, from_chat_id: m.chat.id, message_id: m.message_id });
  await say(m.chat.id, L.question);
}

const WALLET = /\b(T[1-9A-HJ-NP-Za-km-z]{33}|0x[0-9a-fA-F]{40}|bc1[0-9a-z]{25,62}|[13][1-9A-HJ-NP-Za-km-z]{25,34}|[EU]Q[\w-]{46}|[1-9A-HJ-NP-Za-km-z]{43,44})\b/;
async function fromTeam(m, botId) {
  const r = m.reply_to_message;
  if (!r || !r.from || r.from.id !== botId) return;
  const id = (r.text || '').match(/\nid:(\d+)$/);
  if (!id) return;
  const uid = id[1], me = st[uid] || {}, l = me.l || (/язык (ru|uk|be|kk)/.test(r.text) ? 'ru' : 'en'), L = T[l];
  const nick = (r.text.match(/Ник TradingView: (\S+)/) || [])[1] || me.nick;
  const c = (m.text || '').trim().toLowerCase().match(/^(открыла?|оплатила?)(?:\s+(\d{1,3}))?[.!]?$/);
  if (c) {
    const trial = c[1].startsWith('откр'), n = Number(c[2] || (trial ? 7 : 1));
    const now = Date.now(); let end;
    if (trial) end = now + n * DAY;
    else { const d = new Date(Math.max(now, me.paid || 0)); d.setUTCMonth(d.getUTCMonth() + n); end = d.getTime(); }
    try { await say(Number(uid), trial ? L.open(date(end, l), nick) : L.paid(date(end, l)), trial ? {} : { reply_markup: kb.menu(L) }); }
    catch (e) { if (!e.code || e.code >= 500) throw e; return say(ADMIN, 'Не отправилось: человек, скорее всего, заблокировал бота.', { reply_to_message_id: m.message_id }); }
    st[uid] = { ...me, nick, l, [trial ? 'trial' : 'paid']: end, step: 0 }; saveState();
    return say(ADMIN, 'Записал: ' + (trial ? 'пробный' : 'Pro') + ' до ' + date(end, 'ru') + '. Человеку написал, в срок напомню.', { reply_to_message_id: m.message_id });
  }
  if (WALLET.test((m.text || '') + ' ' + (m.caption || ''))) return say(ADMIN, 'Не отправил: в сообщении адрес кошелька. Боту такое пересылать нельзя, Telegram может его ограничить. Напиши человеку лично: нажми на его имя в карточке.', { reply_to_message_id: m.message_id });
  try {
    await call('copyMessage', { chat_id: Number(id[1]), from_chat_id: m.chat.id, message_id: m.message_id });
    await say(ADMIN, 'Отправлено ✓', { reply_to_message_id: m.message_id });
  } catch (e) {
    await say(ADMIN, 'Не отправилось: человек, скорее всего, заблокировал бота.', { reply_to_message_id: m.message_id });
  }
}

// Напоминания: за 2 дня до конца пробного, за 3 дня до конца Pro и в день окончания
async function remind() {
  const now = Date.now();
  for (const [uid, p] of Object.entries(st)) {
    const pro = (p.paid || 0) > 0, end = pro ? p.paid : p.trial; if (!end) continue;
    const L = T[p.l] || T.ru, step = now >= end ? 2 : now >= end - (pro ? 3 : 2) * DAY ? 1 : 0;
    if (step <= (p.step || 0)) continue;
    if (step === 2) await say(ADMIN, '🔴 ' + (pro ? 'Pro закончился' : 'Пробный закончился') + '\nНик TradingView: ' + (p.nick || 'не указан') + '\nЗакрой доступ в TradingView, если человек не продлил.\nid:' + uid);
    if (!p.mute) try { await say(Number(uid), step === 1 ? (pro ? L.soonP : L.soonT)(date(end, p.l || 'ru')) : pro ? L.endP : L.endT, { reply_markup: kb.buy(L) }); }
    catch (e) { if (!e.code || e.code >= 500) throw e; }
    p.step = step; saveState();
  }
}

async function main() {
  if (!TOKEN) throw new Error('нет TELEGRAM_BOT_TOKEN');
  const me = await call('getMe');
  const hook = await call('getWebhookInfo');
  if (hook.url) throw new Error('у бота включён webhook, входящие забирает другой сервис');
  if (!ADMIN) { // группа ещё не указана: очередь только просматриваем, ничего из неё не забираем
    const ups = await call('getUpdates', { limit: 100, timeout: 0, allowed_updates: ['message'] });
    const groups = new Set(ups.map(u => u.message).filter(m => m && m.chat.type !== 'private' && /^\/id(@\w+)?$/.test(m.text || '')).map(m => m.chat.id));
    // номер шлём только при ручном запуске, чтобы не повторять его каждые 5 минут
    if (process.env.GITHUB_EVENT_NAME === 'workflow_dispatch') for (const g of groups) await say(g, 'Номер этой группы: ' + g);
    console.log('группа команды не указана; в очереди: ' + ups.length + ', групп с командой /id: ' + groups.size);
    return;
  }
  // проверяем группу до разбора очереди: если она недоступна, сообщения людей остаются в очереди
  try { await call('sendChatAction', { chat_id: ADMIN, action: 'typing' }); }
  catch (e) { if (!e.moved) throw new Error('группа команды недоступна (' + e.message + ')'); ADMIN = String(e.moved); console.log('группа сменила номер на ' + ADMIN + ', обновите config.json'); }
  st = loadState();
  let offset, done = 0, failed = 0; const count = {};
  for (;;) {
    const ups = await call('getUpdates', { offset, limit: 100, timeout: 0, allowed_updates: ['message'] });
    if (!ups.length) break;
    for (const up of ups) {
      const m = up.message;
      try {
        if (m && /^\/id(@\w+)?$/.test(m.text || '') && m.chat.type !== 'private') await say(m.chat.id, 'Номер этой группы: ' + m.chat.id);
        else if (m && m.chat.type === 'private') {
          count[m.from.id] = (count[m.from.id] || 0) + 1;
          if (count[m.from.id] <= MAX_PER_USER) await fromUser(m);
        } else if (m && String(m.chat.id) === ADMIN) await fromTeam(m, me.id);
        done++;
      } catch (e) {
        failed++; console.log('ошибка: ' + e.message);
        // сеть или сбой Telegram: оставляем сообщение в очереди до следующего запуска
        if (!e.code || e.code >= 500) { if (offset) await call('getUpdates', { offset, limit: 1, timeout: 0 }); throw e; }
      }
      offset = up.update_id + 1;
    }
  }
  await remind();
  console.log('обработано: ' + done + ', ошибок: ' + failed);
}
if (require.main === module) main().catch(e => { console.error(e.message); process.exit(1); });
module.exports = { findNick };
