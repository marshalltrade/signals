// Меню и описание бота. Запускается вручную: Actions, Marshall inbox, setup = true
const API = (process.env.TG_API || 'https://api.telegram.org') + '/bot' + process.env.TELEGRAM_BOT_TOKEN + '/';
async function call(m, b) {
  const j = await (await fetch(API + m, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) })).json();
  if (!j.ok) throw new Error(m + ': ' + j.error_code + ' ' + j.description); console.log(m + ' ok');
}
const ru = [['start', 'Меню'], ['trial', '7 дней бесплатно'], ['pay', 'Оформить или продлить Pro'], ['question', 'Задать вопрос'], ['lang', 'Язык / Language / اللغة'], ['stop', 'Не присылать сообщения'], ['paysupport', 'Вопрос по оплате']];
const en = [['start', 'Menu'], ['trial', '7 days free'], ['pay', 'Get or renew Pro'], ['question', 'Ask a question'], ['lang', 'Language / اللغة / Язык'], ['stop', 'Stop messages'], ['paysupport', 'Payment help']];
const ar = [['start', 'القائمة'], ['trial', '7 أيام مجانًا'], ['pay', 'الاشتراك في Pro أو تجديده'], ['question', 'اطرح سؤالًا'], ['lang', 'اللغة / Language'], ['stop', 'إيقاف الرسائل'], ['paysupport', 'مساعدة في الدفع']];
const c = a => a.map(([command, description]) => ({ command, description }));
const dRu = 'Marshall Trade: куда смотрит рынок и где вход, стоп и тейки. Пять индикаторов для TradingView с примерами и калькулятор риска.\n\n1. Нажми «Старт» внизу.\n2. Бот сразу пришлёт меню и расскажет, как получить Marshall Signal на 7 дней бесплатно.\n3. Хочешь быстрее? Сразу пришли сюда свой ник TradingView, заявка не потеряется.\n\nЭто инструмент анализа, а не совет. Прибыль не гарантируется.';
const dEn = 'Marshall Trade: where the market points, with entry, stop and targets. Five TradingView indicators with examples and a risk calculator.\n\n1. Tap Start below.\n2. The bot replies right away with a menu and explains how to get Marshall Signal free for 7 days.\n3. In a hurry? Send your TradingView username right away, your request will not be lost.\n\nAn analysis tool, not advice. Profit is not guaranteed.';
const dAr = 'Marshall Trade: الذهب والعملات الرقمية، إلى أين يتجه السوق وأين أهم المستويات. خمسة مؤشرات لـ TradingView مع أمثلة وحاسبة مخاطرة.\n\n1. اضغط Start أدناه.\n2. يرد البوت فورًا بقائمة ويشرح كيف تحصل على Marshall Signal مجانًا لمدة 7 أيام.\n3. مستعجل؟ أرسل اسم المستخدم في TradingView مباشرة.\n\nأداة تحليل وليست نصيحة. الربح غير مضمون.';
(async () => {
  const scope = { type: 'all_private_chats' };
  await call('setMyCommands', { commands: c(en), scope });
  await call('setMyCommands', { commands: c(ru), scope, language_code: 'ru' });
  await call('setMyCommands', { commands: c(ar), scope, language_code: 'ar' });
  await call('setMyDescription', { description: dAr, language_code: 'ar' });
  await call('setMyDescription', { description: dEn });
  await call('setMyDescription', { description: dRu, language_code: 'ru' });
})().catch(e => { console.error(e.message); process.exit(1); });
