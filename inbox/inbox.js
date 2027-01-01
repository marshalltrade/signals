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
    hello: 'Привет! Это Marshall Trade. Рад, что ты здесь.\n\nШаг 1. Открой приложение: там видно, куда смотрит рынок и где сейчас вход, стоп и тейки.\n\nШаг 2. Понравится, поставь Marshall Signal на свой TradingView. Первые 7 дней бесплатно, карта не нужна. Нажми «7 дней бесплатно на моём графике» или просто пришли сюда свой ник TradingView.\n\nЕсть вопрос? Напиши его здесь, ответит живой человек.',
    trial: 'Пробный доступ к Marshall Signal: 7 дней, без карты.\n\nПришли одним сообщением свой ник на TradingView, например: Trader_123\n\nНик виден в TradingView, если нажать на свой профиль.',
    had: 'Пробный период у тебя уже был, он даётся один раз. Чтобы пользоваться дальше, оформи Pro.',
    nick: n => 'Принял ник: ' + n + '\n\nЧто дальше:\n1. Откроем Marshall Signal и напишем сюда. Доступ даёт живой человек, поэтому не мгновенно.\n2. 7 дней пользуешься бесплатно. Сейчас платить ничего не нужно.\n3. Понравится, переходи на Marshall Pro: все 5 индикаторов, $150 в месяц, за год дешевле. Не понравится, доступ просто закроется, списаний нет.\n\nОшибся в нике? Пришли правильный.',
    nickPay: n => 'Принял ник: ' + n + '\n\nДальше тебе напишут с аккаунта ' + cfg.support + ' и пришлют реквизиты. После оплаты откроем на этот ник все 5 индикаторов, и бот сообщит здесь.\n\nОшибся в нике? Пришли правильный.',
    term: (y, n) => 'Записал: Marshall Pro ' + (y ? 'на год' : 'на месяц, $150') + '.\n\n' + (n ? 'Ник TradingView: ' + n + '. Если он другой, пришли новый.\n\n' : 'Пришли одним сообщением свой ник TradingView, на него откроем доступ.\n\n') + 'Дальше тебе напишут с аккаунта ' + cfg.support + ' и пришлют ' + (y ? 'точную сумму за год и реквизиты' : 'реквизиты') + '. Оплата криптовалютой. Кто-то другой от имени Marshall: мошенник.',
    question: 'Сообщение получил, передал команде. Ответ придёт в этот чат.',
    ask: 'Напиши свой вопрос одним сообщением, ответ придёт сюда.',
    pay: 'Marshall Pro: все 5 закрытых индикаторов, любая монета и таймфрейм, помощь с настройкой.\n\nМесяц: $150\nГод: выходит дешевле, точную сумму скажем лично\n\nКак это проходит:\n1. Выбираешь срок кнопкой ниже.\n2. Тебе пишут с аккаунта ' + cfg.support + ' и присылают реквизиты, оплата криптовалютой.\n3. Открываем все 5 индикаторов на твой ник TradingView, бот пишет, до какого числа.\n\nАвтосписания нет. За 3 дня до конца напомню.',
    open: (d, n) => 'Доступ к Marshall Signal открыт' + (n ? ' для ' + n : '') + ', до ' + d + '.\n\nГде найти: TradingView, график, «Индикаторы», раздел «По приглашению» (Invite-only). Если его не видно, обнови страницу.\n\nНачни с 15м или 1ч. Не получается? Напиши сюда.',
    paid: d => 'Оплата получена, спасибо! Pro активен до ' + d + '.\n\nИндикаторы лежат в TradingView: «Индикаторы», раздел «По приглашению» (Invite-only). За 3 дня до конца срока напомню.',
    soonT: d => 'Пробный доступ к Marshall Signal закончится ' + d + '.\n\nЕсли он прижился на твоём графике, оформи Pro: Marshall Signal останется, и к нему добавятся ещё четыре. Блоки с объёмом, лимитки со стопом до 3%, карта структуры и возврат к большому объёму.\n\nАвтосписания нет. Ничего не сделаешь, доступ просто закроется.',
    endT: 'Пробный период закончился, доступ к Marshall Signal закрываем.\n\nПродолжить можно с Pro. Приложение и бесплатные индикаторы остаются у тебя.',
    soonP: d => 'Pro активен до ' + d + '. Продли заранее, чтобы индикаторы не пропали с графика.',
    endP: 'Срок Pro закончился. Продлить можно в любой момент, индикаторы вернутся на тот же ник.',
    stop: 'Понял, больше не присылаю. Писать сюда можно как обычно.',
    wa: 'Готово. Завтра пришлю первое: как читать сетап за минуту.\n\nВсего будет 4 коротких сообщения за 12 дней. Не понравится, напиши /stop.',
    b: { m1: 'Месяц, $150', m12: 'Год, дешевле', mine: '🎁 7 дней бесплатно на моём графике', app: '📈 Открыть рынок сегодня', trial: '🎁 7 дней бесплатно', pro: '⭐ Что входит в Pro', free: '🧩 Бесплатные индикаторы', base: '📘 Как читать график', ch: '📣 Канал', buy: '⭐ Оформить Pro' }
  },
  en: {
    hello: 'Hi! This is Marshall Trade, good to see you.\n\nStep 1. Open the app: it shows where the market points and where the entry, stop and targets are (in Russian for now).\n\nStep 2. Like it? Put Marshall Signal on your own TradingView. The first 7 days are free, no card. Tap the 7 days button or just send your TradingView username here.\n\nHave a question? Type it here, a real person answers.',
    trial: 'Trial access to Marshall Signal: 7 days, no card.\n\nSend your TradingView username in one message, for example: Trader_123',
    had: 'You have already had the trial, it is given once. To keep using it, get Pro.',
    nick: n => 'Got your username: ' + n + '\n\nWhat happens next:\n1. We open Marshall Signal and write here. A real person does it, so it may take a while.\n2. You use it free for 7 days. Nothing to pay now.\n3. Like it? Move to Marshall Pro: all 5 indicators, $150 a month, a year costs less. Not for you? Access simply closes, no charges.\n\nA typo in the username? Send the right one.',
    nickPay: n => 'Got your username: ' + n + '\n\nNext, ' + cfg.support + ' will message you with payment details. After payment we open all 5 indicators for this username and the bot tells you here.\n\nA typo? Send the right one.',
    term: (y, n) => 'Noted: Marshall Pro ' + (y ? 'for a year' : 'for a month, $150') + '.\n\n' + (n ? 'TradingView username: ' + n + '. If it is different, send the new one.\n\n' : 'Send your TradingView username in one message, we open access for it.\n\n') + 'Next, ' + cfg.support + ' will message you with ' + (y ? 'the exact yearly price and ' : '') + 'payment details. Payment is in crypto. Anyone else writing on behalf of Marshall is a scammer.',
    question: 'Got your message and passed it to the team. The answer will come to this chat.',
    ask: 'Type your question in one message, the answer will come here.',
    pay: 'Marshall Pro: all 5 closed indicators, any coin and timeframe, help with setup.\n\nMonth: $150\nYear: costs less, we tell you the exact price personally\n\nHow it works:\n1. Choose a term below.\n2. ' + cfg.support + ' messages you with payment details, payment is in crypto.\n3. We open all 5 indicators for your TradingView username and the bot tells you the end date.\n\nNo auto-charge. I will remind you 3 days before the end.',
    open: (d, n) => 'Access to Marshall Signal is open' + (n ? ' for ' + n : '') + ', until ' + d + '.\n\nWhere to find it: TradingView chart, Indicators, Invite-only scripts. If it is not there, refresh the page.\n\nStart with 15m or 1h. Any trouble? Write here.',
    paid: d => 'Payment received, thank you! Pro is active until ' + d + '.\n\nFind the indicators in TradingView: Indicators, Invite-only scripts. I will remind you 3 days before the end.',
    soonT: d => 'Your Marshall Signal trial ends on ' + d + '.\n\nIf it earned a place on your chart, get Pro: Marshall Signal stays and four more come with it. Volume blocks, limit entries with a stop up to 3%, a structure map and returns to big volume.\n\nNo auto-charge. Do nothing and access simply closes.',
    endT: 'The trial is over and access to Marshall Signal is being closed.\n\nYou can go on with Pro. The app and the free indicators stay with you.',
    soonP: d => 'Pro is active until ' + d + '. Renew in advance so the indicators stay on your chart.',
    endP: 'Your Pro has ended. You can renew any time, the indicators come back to the same username.',
    stop: 'Got it, I will not send more. You can still write here as usual.',
    wa: 'Done. Tomorrow I will send the first one: how to read a setup in a minute.\n\nFour short messages over 12 days. Not for you? Send /stop.',
    b: { m1: 'Month, $150', m12: 'Year, costs less', mine: '🎁 7 days free on my chart', app: '📈 Open the app', trial: '🎁 7 days free', pro: '⭐ What is in Pro', free: '🧩 Free indicators', base: '📘 How to read it', ch: '📣 Channel', buy: '⭐ Get Pro' }
  }
};
// Сопровождение: [через сколько дней, русский текст, английский текст, кнопка, экран приложения или bot:команда]
// lead: нажал «Старт», но ник не прислал. trial: идёт или закончился пробный. pay: хотел Pro, но не оплатил. paid: купил.
const SEQ = {
  lead: [
    [1, 'Как прочитать сетап за минуту.\n\nЖёлтая линия: вход. Красная: место, где идея сломалась. Две зелёные: где забирать прибыль.\n\nНа первой зелёной закрываешь часть и ставишь стоп на вход. Дальше сделка идёт без риска по цене входа.\n\nПосмотри, что стоит на BTC прямо сейчас.', 'How to read a setup in a minute.\n\nYellow line: entry. Red: where the idea is broken. Two green lines: where to take profit.\n\nAt the first green line you close a part and move the stop to entry.\n\nSee what is on BTC right now.', ['Открыть рынок сегодня', 'Open the market today'], ''],
    [3, 'Почему депозит тает даже при хороших входах? Чаще всего виноват объём: вошёл на глаз, поймал три стопа, и минус треть.\n\nВ приложении есть калькулятор. Ставишь депозит и риск 1%, вход и стоп он подтянет из сетапа сам. Десять секунд, и знаешь, сколько брать.', 'Why does a deposit melt even with good entries? Usually it is position size.\n\nThe app has a calculator. Enter your deposit and 1% risk, it takes entry and stop from the setup. Ten seconds and you know your size.', ['Посчитать объём', 'Count my size'], 'risk'],
    [6, 'В приложении Marshall Signal стоит на пяти монетах. На твоём TradingView он встанет на любую, и оповещение о новом сигнале придёт сразу, не надо сидеть у графика.\n\nПроверить можно 7 дней бесплатно, карта не нужна. Пришли сюда свой ник TradingView, остальное сделаем мы.', 'In the app Marshall Signal covers five coins. On your own TradingView it works on any coin, with your own alerts, so you do not have to sit at the chart.\n\nTry it for 7 days free, no card. Send your TradingView username here and we do the rest.', ['Как он работает', 'How it works'], 'signal'],
    [12, 'Последнее сообщение, дальше не отвлекаю.\n\n7 дней Marshall Signal за тобой, срока у предложения нет. Когда появится время спокойно посмотреть его на своём графике, пришли ник TradingView.\n\nПриложение и бесплатные индикаторы остаются у тебя.', 'The last message, I will not bother you after this.\n\nYour 7 days of Marshall Signal do not expire. When you have time to try it on your chart, send your TradingView username.\n\nThe app and the free indicators stay with you.', ['Открыть приложение', 'Open the app'], '']
  ],
  trial: [
    [1, 'День второй. Поставил Marshall Signal на график?\n\nСделай одну вещь: поставь оповещение, тогда сигнал сам тебя найдёт. В TradingView нажми на часы «Оповещения», создай новое, в условии выбери Marshall Signal и «Любой вызов функции alert()».\n\nНе получается? Напиши сюда, поможем.', 'Day two. Is Marshall Signal on your chart?\n\nDo one thing: set an alert and the signal will find you. In TradingView open Alerts, create one, choose Marshall Signal and "Any alert() function call".\n\nStuck? Write here, we will help.', ['Как читать сигнал', 'How to read it'], 'signal'],
    [2, 'Сегодня про тейки. Самая дорогая ошибка: держать всю позицию до конца и смотреть, как плюс превращается в ноль.\n\nЦена дошла до TP1: закрой часть, стоп перенеси на вход. Остаток пусть идёт к TP2. Тренд сменился раньше: выходи, не спорь с графиком.', 'Today about targets. The most expensive mistake is holding the whole position and watching profit turn into zero.\n\nPrice reached TP1: close a part, move the stop to entry. Let the rest go to TP2. Trend changed earlier: get out.', ['Открыть график', 'Open the chart'], 'chart'],
    [3, 'Один фильтр, который убирает много лишних входов: старший таймфрейм.\n\nПеред сделкой открой 4ч. Сигнал на 15м или 1ч смотрит туда же, куда 4ч? Тогда он спокойнее. Против? Бери меньше или пропусти.\n\nИ не торгуй боковик: там сигналы меняются один за другим.', 'One filter that removes many bad entries: the higher timeframe.\n\nBefore a trade open 4h. If the signal on 15m or 1h points the same way, it is calmer. Against it? Take less or skip.\n\nAnd do not trade a flat market.', ['Куда смотрит 4ч', 'Where 4h points'], ''],
    [4, 'Середина пробного периода. Как тебе Marshall Signal?\n\nНапиши одним сообщением, что торгуешь и на каком таймфрейме. Посмотрим, как настроить его под тебя. Отвечает живой человек.', 'Halfway through the trial. How is Marshall Signal doing?\n\nTell us in one message what you trade and on which timeframe. We will see how to set it up for you. A real person answers.', null, ''],
    [10, 'Три дня без Marshall Signal. Если на графике его не хватает, доступ вернётся на тот же ник, как только оформишь Pro.\n\nА если не подошёл, напиши почему. Одной строки достаточно.', 'Three days without Marshall Signal. If you miss it on the chart, access comes back to the same username.\n\nIf it was not for you, tell us why. One line is enough.', ['Оформить Pro', 'Get Pro'], 'bot:pay'],
    [21, 'Последнее сообщение от меня. Место под твоим ником свободно, вернуться можно в любой момент.\n\nПриложение работает как раньше: рынок, график и калькулятор открыты.', 'The last message from me. You can come back any time with the same username.\n\nThe app works as before: market, chart and calculator are open.', ['Сравнить доступ', 'Compare plans'], 'pro']
  ],
  pay: [
    [1, 'Вчера ты смотрел Marshall Pro. Остались вопросы по оплате, сроку или индикаторам? Спроси прямо здесь, ответит живой человек.\n\nЕсли ещё выбираешь, вот все пять с примерами.', 'Yesterday you looked at Marshall Pro. Any questions about payment, terms or the indicators? Ask right here, a real person answers.\n\nStill choosing? Here are all five with examples.', ['Посмотреть все пять', 'See all five'], 'ind'],
    [4, 'Сомневаться перед покупкой нормально. Если ещё не пробовал Marshall Signal, начни с 7 бесплатных дней: пришли ник TradingView, и сам увидишь, твоё это или нет.\n\nПро Pro больше не напоминаю.', 'It is fine to hesitate. If you have not tried Marshall Signal yet, start with 7 free days: send your TradingView username and see for yourself.\n\nI will not remind you about Pro again.', ['Сравнить доступ', 'Compare plans'], 'pro']
  ],
  paid: [
    [1, 'У тебя все пять индикаторов. Не ставь их на график сразу, начни с пары.\n\nStructure SMC показывает, куда идёт рынок. Marshall Signal даёт вход в эту сторону. Привыкнешь, добавь Marshall Pro: он покажет, есть ли за входом объём.', 'You have all five indicators. Do not put them all on the chart, start with two.\n\nStructure SMC shows where the market goes. Marshall Signal gives an entry that way. Then add Marshall Pro to see if there is volume behind it.', ['Что делает каждый', 'What each one does'], 'ind'],
    [4, 'Чтобы не сидеть у графика, поставь оповещения на свои монеты. TradingView, часы «Оповещения», условие: индикатор Marshall, «Любой вызов функции alert()».\n\nЗа входом заранее следит Clean Limit: он показывает, куда поставить лимитку.', 'To avoid sitting at the chart, set alerts on your coins. TradingView, Alerts, condition: a Marshall indicator, "Any alert() function call".\n\nClean Limit shows where to place a limit order in advance.', ['Как работает Clean Limit', 'How Clean Limit works'], 'limit'],
    [10, 'Десять дней с Marshall Pro. Всё ли понятно, что мешает, чего не хватает? Напиши сюда: что-то подскажем сразу, что-то доделаем в новых версиях.', 'Ten days with Marshall Pro. Is everything clear, is anything missing? Write here: some things we can answer right away, others go into new versions.', null, '']
  ]
};

// Кнопки открывают нужный экран приложения сразу, боту для этого просыпаться не надо
const web = (text, tab) => ({ text, web_app: { url: APP + (tab ? '?tab=' + tab : '') } });
const kb = {
  menu: L => ({ inline_keyboard: [[web(L.b.app)], [web(L.b.trial, 'pro'), web(L.b.free, 'ind')], [web(L.b.base, 'base'), { text: L.b.ch, url: cfg.channel }]] }),
  first: L => ({ inline_keyboard: [[web(L.b.app)], [{ text: L.b.mine, url: 'https://t.me/MarshallTradeBot?start=trial' }], [web(L.b.base, 'signal'), { text: L.b.ch, url: cfg.channel }]] }),
  buy: L => ({ inline_keyboard: [[{ text: L.b.buy, url: 'https://t.me/MarshallTradeBot?start=pay' }], [web(L.b.pro, 'pro')]] }),
  pay: L => ({ inline_keyboard: [[{ text: L.b.m1, url: 'https://t.me/MarshallTradeBot?start=pay_month' }, { text: L.b.m12, url: 'https://t.me/MarshallTradeBot?start=pay_year' }], [web(L.b.pro, 'pro')]] })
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
function findNick(text, asked) {
  const t = text.trim();
  let m = t.match(/tradingview\.com\/u\/([A-Za-z0-9_.-]{2,40})/i);
  if (m) return m[1];
  m = t.match(/(?:ник|nick(?:name)?|username)\s*[:\-]?\s*@?([A-Za-z0-9_.-]{3,40})\s*$/i);
  if (m) return m[1];
  m = t.match(/^@?([A-Za-z0-9_.-]{3,40})$/);
  if (m && (asked || /[0-9_A-Z]/.test(m[1])) && !/^(hi|hello|hey|yes|no|ok|okay|thanks|thank|start|help|trial)$/i.test(m[1])) return m[1];
  return null;
}

async function fromUser(m) {
  const u = m.from, l = lang(u), L = T[l], text = m.text || '', me = st[u.id] || {};
  const cmd = (text.match(/^\/(\w+)(?:@\w+)?(?:\s+(\w+))?/) || []).slice(1);
  const act = cmd[0] === 'start' ? cmd[1] || 'start' : cmd[0];
  const who = '<a href="tg://user?id=' + u.id + '">' + esc([u.first_name, u.last_name].filter(Boolean).join(' ') || 'без имени') + '</a>' + (u.username ? ' (@' + esc(u.username) + ')' : '');
  const card = (head, body) => say(ADMIN, head + '\nОт: ' + who + ', язык ' + esc(u.language_code || '?') + (me.nick ? '\nНик раньше: <code>' + esc(me.nick) + '</code>' : '') + (body || '') + '\nid:' + u.id, { parse_mode: 'HTML' });
  const how = '\n\nОтветь на это сообщение, и ответ уйдёт человеку.\nОткрыл пробный: ответь «открыл». Получил оплату: ответь «оплатил 1» (число месяцев).';
  if (m.write_access_allowed) { st[u.id] = { ...me, l, lead: me.lead || Date.now(), mute: false }; saveState(); return say(m.chat.id, L.wa, { reply_markup: kb.menu(L) }); }
  if (act && act !== 'stop' && !me.lead) { me.lead = Date.now(); me.l = l; st[u.id] = me; saveState(); }
  if (['trial', 'pay', 'pay_month', 'pay_year'].includes(act)) { me.asked = true; st[u.id] = me; saveState(); } // ждём ник: принимаем и слово из маленьких букв
  const term = act === 'pay_year' ? 'год' : act === 'pay_month' ? 'месяц' : null;
  if (term) me.want = term;
  if ((act === 'pay' || term) && !(me.paid > Date.now())) { st[u.id] = { ...me, payAt: Date.now(), sq: { ...me.sq, pay: 0 } }; saveState(); }
  if (act === 'trial') return me.trial ? say(m.chat.id, L.had, { reply_markup: kb.buy(L) }) : say(m.chat.id, L.trial);
  if (term) { await card('💳 Хочет Pro: ' + (term === 'год' ? 'ГОД, назови сумму' : 'месяц, $150') + (me.nick ? '' : ', ник ещё не прислал'), how); return say(m.chat.id, L.term(term === 'год', me.nick)); }
  if (act === 'pay') { await card('💳 Хочет оформить Pro', how); return say(m.chat.id, L.pay, { reply_markup: kb.pay(L) }); }
  if (act === 'question' || act === 'paysupport') return say(m.chat.id, L.ask);
  if (act === 'stop') { st[u.id] = { ...me, mute: true }; saveState(); return say(m.chat.id, L.stop); }
  if (act) return say(m.chat.id, L.hello, { reply_markup: kb.first(L) });
  const nick = text ? findNick(text, me.asked) : null;
  if (nick) {
    const buys = !!me.want && Date.now() - (me.payAt || 0) < 14 * DAY && !(me.paid > Date.now());
    await card((buys ? '💳 Ник для Pro, срок: ' + me.want : me.trial ? '🟡 Прислал ник, пробный уже был' : '🟢 Заявка на доступ') + '\nНик TradingView: <code>' + esc(nick) + '</code>', how);
    st[u.id] = { ...me, nick, l, nickAt: Date.now(), wait: !me.trial && !buys, asked: false }; saveState();
    const active = me.paid > Date.now() || me.trial > Date.now();
    if (buys) return say(m.chat.id, L.nickPay(nick));
    return me.trial && !active ? say(m.chat.id, L.had, { reply_markup: kb.buy(L) }) : say(m.chat.id, L.nick(nick), { reply_markup: { inline_keyboard: [[web(L.b.pro, 'pro')]] } });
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
    st[uid] = { ...me, nick, l, want: trial ? me.want : null, [trial ? 'trial' : 'paid']: end, [trial ? 'trialAt' : 'paidAt']: now, step: 0, wait: false, lastN: now, sq: { ...me.sq, ...(trial ? { trial: 0 } : me.paid > now ? {} : { paid: 0 }) } }; saveState();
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
    p.step = step; p.lastN = now; saveState();
  }
}

// Какая цепочка сейчас ведёт человека и от какого дня её считать
function track(p, now) {
  if (p.paid) return p.paid > now && p.paidAt ? ['paid', p.paidAt] : null;
  if (p.payAt && (p.sq || {}).pay < SEQ.pay.length) return ['pay', p.payAt];
  if (p.trial) return p.trialAt ? ['trial', p.trialAt] : null;
  return p.lead && !p.nick && !p.payAt ? ['lead', p.lead] : null;
}
async function nurture(now = Date.now()) {
  const h = new Date(now).getUTCHours(); let sent = 0;
  for (const [uid, p] of Object.entries(st)) {
    // ник ждёт доступа больше 6 часов: напоминаем команде один раз
    if (p.wait && now - p.nickAt > 6 * 36e5) { await say(ADMIN, '🟠 Ник ждёт доступа больше 6 часов: ' + p.nick + '\nОткрой в TradingView и ответь на это сообщение «открыл».\nязык ' + (p.l || 'ru') + '\nid:' + uid); p.wait = false; saveState(); }
    if (p.mute || h < 7 || h >= 18 || now - (p.lastN || 0) < 20 * 36e5) continue; // 10:00-21:00 по Москве, не чаще раза в сутки
    const t = track(p, now); if (!t) continue;
    // пробный могли открыть не на 7 дней
    const q = SEQ[t[0]], days = t[0] !== 'trial' ? (now - t[1]) / DAY : now < p.trial ? Math.min(7, (now - t[1]) / DAY) : 7 + (now - p.trial) / DAY;
    let i = (p.sq || {})[t[0]] || 0;
    while (i < q.length - 1 && days >= q[i + 1][0]) i++; // опоздавшие не досылаем пачкой
    if (i >= q.length || days < q[i][0]) continue;
    const [, ru, en, btn, where] = q[i], e = p.l === 'en' ? 1 : 0;
    const b = btn && (where.startsWith('bot:') ? { text: btn[e], url: 'https://t.me/MarshallTradeBot?start=' + where.slice(4) } : web(btn[e], where));
    try { await say(Number(uid), (e ? en : ru) + (t[0] === 'paid' ? '' : e ? '\n\nStop messages: /stop' : '\n\nНе присылать: /stop'), b ? { reply_markup: { inline_keyboard: [[b]] } } : {}); sent++; }
    catch (x) { if (!x.code || x.code >= 500) throw x; if (x.code === 403) p.mute = true; }
    p.sq = { ...p.sq, [t[0]]: i + 1 }; p.lastN = now; saveState();
  }
  return sent;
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
  const sent = await nurture();
  console.log('обработано: ' + done + ', ошибок: ' + failed + ', подсказок отправлено: ' + sent);
}
if (require.main === module) main().catch(e => { console.error(e.message); process.exit(1); });
module.exports = { findNick, SEQ, nurture, track, _set: (s, a) => { st = s; ADMIN = a; } };
