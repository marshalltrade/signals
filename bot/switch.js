// Переезд бота: проверяет новый дом, переносит людей и включает мгновенную доставку. Запуск: Actions, Marshall bot switch
const fs = require('fs'), crypto = require('crypto'), path = require('path');
const TOKEN = process.env.TELEGRAM_BOT_TOKEN, HOST = (process.env.HOST || '').replace(/\/+$/, ''), API = 'https://api.telegram.org/bot' + TOKEN + '/';
const sign = w => crypto.createHash('sha256').update('marshall-' + w + ':' + TOKEN).digest('hex');
const tg = async (m, b) => { const j = await (await fetch(API + m, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b || {}) })).json(); if (!j.ok) throw new Error(m + ': ' + j.error_code); return j.result; };
(async () => {
  if (process.env.BACK === 'true') { await tg('deleteWebhook'); return console.log('вернули прежнего бота'); }
  if (!/^https:\/\/[a-z0-9.-]+\.workers\.dev$/.test(HOST)) throw new Error('нужен адрес вида https://имя.workers.dev');
  const hi = await (await fetch(HOST + '/')).text(); if (!/ready/.test(hi)) throw new Error('новый бот не настроен: ' + hi.slice(0, 60));
  const f = path.join(__dirname, '../inbox/access.enc'); let st = {};
  if (fs.existsSync(f)) {
    const b = Buffer.from(fs.readFileSync(f, 'utf8'), 'base64'), d = crypto.createDecipheriv('aes-256-gcm', crypto.scryptSync(TOKEN, 'marshall-access', 32), b.subarray(0, 12));
    d.setAuthTag(b.subarray(12, 28)); st = JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString());
  }
  const r = await fetch(HOST + '/import', { method: 'POST', headers: { 'X-Import': sign('import'), 'Content-Type': 'application/json' }, body: JSON.stringify(st) });
  if (!r.ok) throw new Error('новый бот не принял данные (' + r.status + '): проверь ключ в его настройках');
  const moved = (await r.json()).moved;
  await tg('setWebhook', { url: HOST + '/hook', secret_token: sign('hook'), allowed_updates: ['message', 'callback_query'], max_connections: 10 });
  const w = await tg('getWebhookInfo'); console.log('перенесено людей: ' + moved + ', доставка включена: ' + (w.url === HOST + '/hook') + ', в очереди: ' + w.pending_update_count + (w.last_error_message ? ', ошибка: ' + w.last_error_message : ''));
})().catch(e => { console.error(e.message); process.exit(1); });
