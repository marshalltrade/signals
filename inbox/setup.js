// Меню и описание бота. Запускается вручную: Actions, Marshall inbox, setup = true
const API = (process.env.TG_API || 'https://api.telegram.org') + '/bot' + process.env.TELEGRAM_BOT_TOKEN + '/';
async function call(m, b) {
  const j = await (await fetch(API + m, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) })).json();
  if (!j.ok) throw new Error(m + ': ' + j.error_code + ' ' + j.description); console.log(m + ' ok');
}
const ru = [['start', 'Меню'], ['trial', '7 дней бесплатно'], ['pay', 'Оформить или продлить Pro'], ['question', 'Задать вопрос'], ['stop', 'Отключить напоминания'], ['paysupport', 'Вопрос по оплате']];
const en = [['start', 'Menu'], ['trial', '7 days free'], ['pay', 'Get or renew Pro'], ['question', 'Ask a question'], ['stop', 'Turn off reminders'], ['paysupport', 'Payment help']];
const c = a => a.map(([command, description]) => ({ command, description }));
const dRu = 'Marshall Trade: живой график с готовыми сетапами, разметка, калькулятор риска и индикаторы для TradingView.\n\nНажми «Открыть», приложение запустится сразу.\n\nХочешь Marshall Signal на свой TradingView? Нажми «Старт» и пришли свой ник, откроем на 7 дней бесплатно.\n\nЭто инструмент анализа, а не финансовый совет.';
const dEn = 'Marshall Trade: a live chart with ready setups, markup, a risk calculator and TradingView indicators.\n\nTap Open to start the app.\n\nWant Marshall Signal on your own TradingView? Tap Start and send your username, we open it for 7 days free.\n\nAn analysis tool, not financial advice.';
(async () => {
  const scope = { type: 'all_private_chats' };
  await call('setMyCommands', { commands: c(en), scope });
  await call('setMyCommands', { commands: c(ru), scope, language_code: 'ru' });
  await call('setMyDescription', { description: dEn });
  await call('setMyDescription', { description: dRu, language_code: 'ru' });
})().catch(e => { console.error(e.message); process.exit(1); });
