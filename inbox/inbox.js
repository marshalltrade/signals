// Marshall Trade: приём личных сообщений боту и ответы из закрытой группы команды.
// Репозиторий и логи публичные: ники, имена и тексты людей сюда не пишем, только количество.
const fs = require('fs');
const path = require('path');
const cfg = JSON.parse(fs.readFileSync(path.join(__dirname, 'config.json'), 'utf8'));
const TOKEN = process.env.TELEGRAM_BOT_TOKEN || '';
let ADMIN = String(process.env.ADMIN_CHAT_ID || cfg.adminChat || '');
const API = (process.env.TG_API || 'https://api.telegram.org') + '/bot' + TOKEN + '/';
const MAX_PER_USER = 5;

const T = {
  ru: {
    hello: 'Привет! Это Marshall Trade.\n\nНужен пробный доступ к индикатору? Пришли сюда свой ник на TradingView одним сообщением, например: Trader_123\n\nЕсли есть вопрос, просто напиши его. Отвечает живой человек, поэтому не мгновенно.',
    nick: n => 'Принял ник: ' + n + '\nЗаявка у нас, ответ придёт в этот чат. Если ошибся в нике, пришли правильный.',
    question: 'Сообщение получил, передал команде. Ответ придёт в этот чат.'
  },
  en: {
    hello: 'Hi! This is Marshall Trade.\n\nWant trial access to an indicator? Send your TradingView username here in one message, for example: Trader_123\n\nHave a question? Just type it. A real person answers, so it may take a while.',
    nick: n => 'Got your username: ' + n + '\nYour request is in, the answer will come to this chat. If you made a typo, send the right one.',
    question: 'Got your message and passed it to the team. The answer will come to this chat.'
  }
};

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
  const u = m.from, L = T[lang(u)], text = m.text || '';
  if (/^\/(start|trial|help)\b/.test(text)) return say(m.chat.id, L.hello);
  const nick = text ? findNick(text) : null;
  const who = esc([u.first_name, u.last_name].filter(Boolean).join(' ') || 'без имени') + (u.username ? ' (@' + esc(u.username) + ')' : '');
  const head = (nick ? '🟢 Заявка на доступ\nНик TradingView: <code>' + esc(nick) + '</code>' : '💬 Сообщение') + '\nОт: ' + who + ', язык ' + esc(u.language_code || '?');
  const body = text && !nick ? '\n\n' + esc(text.slice(0, 3000)) : '';
  await say(ADMIN, head + body + '\n\nОтветь на это сообщение, и ответ уйдёт человеку.\nid:' + u.id, { parse_mode: 'HTML' });
  if (!text) await call('copyMessage', { chat_id: ADMIN, from_chat_id: m.chat.id, message_id: m.message_id });
  await say(m.chat.id, nick ? L.nick(nick) : L.question);
}

async function fromTeam(m, botId) {
  const r = m.reply_to_message;
  if (!r || !r.from || r.from.id !== botId) return;
  const id = (r.text || '').match(/\nid:(\d+)$/);
  if (!id) return;
  try {
    await call('copyMessage', { chat_id: Number(id[1]), from_chat_id: m.chat.id, message_id: m.message_id });
    await say(ADMIN, 'Отправлено ✓', { reply_to_message_id: m.message_id });
  } catch (e) {
    await say(ADMIN, 'Не отправилось: человек, скорее всего, заблокировал бота.', { reply_to_message_id: m.message_id });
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
  console.log('обработано: ' + done + ', ошибок: ' + failed);
}
if (require.main === module) main().catch(e => { console.error(e.message); process.exit(1); });
module.exports = { findNick };
