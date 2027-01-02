// Marshall Trade: бот @MarshallTradeBot на Cloudflare Workers.
// Telegram присылает сообщения сразу (webhook), ответ уходит за секунду. Люди хранятся в базе D1 (привязка DB).
// Ключ бота лежит только в секрете TELEGRAM_BOT_TOKEN. В код и логи ключ, ники и тексты людей не пишем.
const ADMIN = '-5369296418', APP = 'https://marshalltrade.github.io/', CHANNEL = 'https://t.me/MarshalTrade77', SUPPORT = '@orbit1402';
const MONTH = '$150', YEAR = '$990', DAY = 864e5, HOUR = 36e5;
// Сопровождение: [через сколько дней, русский текст, английский текст, кнопка, экран приложения или bot:команда]
const SEQ = {
  lead: [
    [1, 'Как прочитать сетап за минуту.\n\nЖёлтая линия: вход. Красная: место, где идея сломалась. Две зелёные: где забирать прибыль.\n\nНа первой зелёной закрываешь часть и ставишь стоп на вход. Дальше сделка идёт без риска по цене входа.\n\nПосмотри, что стоит на BTC прямо сейчас.', 'How to read a setup in a minute.\n\nYellow line: entry. Red: where the idea is broken. Two green lines: where to take profit.\n\nAt the first green line you close a part and move the stop to entry.\n\nSee what is on BTC right now.', ['Открыть рынок сегодня', 'Open the market today'], ''],
    [3, 'Почему депозит тает даже при хороших входах? Чаще всего виноват объём: вошёл на глаз, поймал три стопа, и минус треть.\n\nВ приложении есть калькулятор. Ставишь депозит и риск 1%, вход и стоп он подтянет из сетапа сам. Десять секунд, и знаешь, сколько брать.', 'Why does a deposit melt even with good entries? Usually it is position size.\n\nThe app has a calculator. Enter your deposit and 1% risk, it takes entry and stop from the setup. Ten seconds and you know your size.', ['Посчитать объём', 'Count my size'], 'risk'],
    [6, 'В приложении Marshall Signal стоит на пяти монетах. На твоём TradingView он встанет на любую, и оповещение о новом сигнале придёт сразу, не надо сидеть у графика.\n\nПроверить можно 7 дней бесплатно, карта не нужна. Пришли сюда свой ник TradingView, остальное сделаем мы.', 'In the app Marshall Signal covers five coins. On your own TradingView it works on any coin, with your own alerts, so you do not have to sit at the chart.\n\nTry it for 7 days free, no card. Send your TradingView username here and we do the rest.', ['Как он работает', 'How it works'], 'signal'],
    [12, 'Последнее сообщение, дальше не отвлекаю.\n\n7 дней Marshall Signal за тобой, срока у предложения нет. Когда появится время спокойно посмотреть его на своём графике, пришли ник TradingView.\n\nПриложение и бесплатные индикаторы остаются у тебя.', 'The last message, I will not bother you after this.\n\nYour 7 days of Marshall Signal do not expire. When you have time to try it on your chart, send your TradingView username.\n\nThe app and the free indicators stay with you.', ['Открыть приложение', 'Open the app'], '']
  ],
  trial: [
    [1, 'Получилось поставить Marshall Signal на график?\n\nНажми кнопку: если да, подскажу следующий шаг. Если нет, сразу поможем.', 'Did you manage to add Marshall Signal to your chart?\n\nTap a button: if yes, I will show the next step. If not, we will help right away.', ['Как читать сигнал', 'How to read it'], 'signal'],
    [2, 'Сегодня про тейки. Самая дорогая ошибка: держать всю позицию до конца и смотреть, как плюс превращается в ноль.\n\nЦена дошла до TP1: закрой часть, стоп перенеси на вход. Остаток пусть идёт к TP2. Тренд сменился раньше: выходи, не спорь с графиком.', 'Today about targets. The most expensive mistake is holding the whole position and watching profit turn into zero.\n\nPrice reached TP1: close a part, move the stop to entry. Let the rest go to TP2. Trend changed earlier: get out.', ['Открыть график', 'Open the chart'], 'chart'],
    [3, 'Один фильтр, который убирает много лишних входов: старший таймфрейм.\n\nПеред сделкой открой 4ч. Сигнал на 15м или 1ч смотрит туда же, куда 4ч? Тогда он спокойнее. Против? Бери меньше или пропусти.\n\nИ не торгуй боковик: там сигналы меняются один за другим.', 'One filter that removes many bad entries: the higher timeframe.\n\nBefore a trade open 4h. If the signal on 15m or 1h points the same way, it is calmer. Against it? Take less or skip.\n\nAnd do not trade a flat market.', ['Куда смотрит 4ч', 'Where 4h points'], ''],
    [4, 'Середина пробного периода. Как тебе Marshall Signal?\n\nОдно нажатие, и мы поймём, чем помочь.', 'Halfway through the trial. How do you like Marshall Signal?\n\nOne tap and we will know how to help.', null, ''],
    [10, 'Три дня без Marshall Signal. Ты не стал продолжать, и нам важно понять почему.\n\nЧто остановило?', 'Three days without Marshall Signal. You decided not to continue, and we want to understand why.\n\nWhat stopped you?', ['Оформить Pro', 'Get Pro'], 'bot:pay'],
    [21, 'Последнее сообщение от меня. Место под твоим ником свободно, вернуться можно в любой момент.\n\nПриложение работает как раньше: рынок, график и калькулятор открыты.', 'The last message from me. You can come back any time with the same username.\n\nThe app works as before: market, chart and calculator are open.', ['Сравнить доступ', 'Compare plans'], 'pro']
  ],
  pay: [
    [1, 'Ты смотрел Marshall Pro. Остались вопросы по оплате, сроку или индикаторам? Спроси прямо здесь, ответит живой человек.\n\nЕсли ещё выбираешь, вот все пять с примерами.', 'Yesterday you looked at Marshall Pro. Any questions about payment, terms or the indicators? Ask right here, a real person answers.\n\nStill choosing? Here are all five with examples.', ['Посмотреть все пять', 'See all five'], 'ind'],
    [4, 'Сомневаться перед покупкой нормально. Если ещё не пробовал Marshall Signal, начни с 7 бесплатных дней: пришли ник TradingView, и сам увидишь, твоё это или нет.\n\nПро Pro больше не напоминаю.', 'It is fine to hesitate. If you have not tried Marshall Signal yet, start with 7 free days: send your TradingView username and see for yourself.\n\nI will not remind you about Pro again.', ['Сравнить доступ', 'Compare plans'], 'pro']
  ],
  paid: [
    [1, 'У тебя все пять индикаторов. Не ставь их на график сразу, начни с пары.\n\nStructure SMC показывает, куда идёт рынок. Marshall Signal даёт вход в эту сторону. Привыкнешь, добавь Marshall Pro: он покажет, есть ли за входом объём.', 'You have all five indicators. Do not put them all on the chart, start with two.\n\nStructure SMC shows where the market goes. Marshall Signal gives an entry that way. Then add Marshall Pro to see if there is volume behind it.', ['Что делает каждый', 'What each one does'], 'ind'],
    [4, 'Чтобы не сидеть у графика, поставь оповещения на свои монеты. TradingView, часы «Оповещения», условие: индикатор Marshall, «Любой вызов функции alert()».\n\nЗа входом заранее следит Clean Limit: он показывает, куда поставить лимитку.', 'To avoid sitting at the chart, set alerts on your coins. TradingView, Alerts, condition: a Marshall indicator, "Any alert() function call".\n\nClean Limit shows where to place a limit order in advance.', ['Как работает Clean Limit', 'How Clean Limit works'], 'limit'],
    [10, 'Десять дней с Marshall Pro. Всё ли понятно, что мешает, чего не хватает? Напиши сюда: что-то подскажем сразу, что-то доделаем в новых версиях.', 'Ten days with Marshall Pro. Is everything clear, is anything missing? Write here: some things we can answer right away, others go into new versions.', null, '']
  ]
};
// Те же касания по-арабски: порядок и дни берутся из SEQ
const SEQ_AR = {
  lead: [
    ['كيف تقرأ الصفقة في دقيقة.\n\nالخط الأصفر: الدخول. الأحمر: حيث تفشل الفكرة. الخطان الأخضران: أين تأخذ الربح.\n\nعند أول خط أخضر تغلق جزءًا وتنقل الوقف إلى سعر الدخول.\n\nشاهد ما يحدث في السوق الآن.', 'افتح السوق اليوم'],
    ['لماذا ينقص الرصيد حتى مع نقاط دخول جيدة؟ غالبًا السبب هو حجم الصفقة.\n\nفي التطبيق حاسبة. أدخل رصيدك ومخاطرة 1%، وستأخذ الدخول والوقف من الصفقة. عشر ثوانٍ وتعرف الحجم المناسب.', 'احسب الحجم'],
    ['في التطبيق يعمل Marshall Signal على خمس عملات رقمية. على حسابك في TradingView يمكنك وضعه على أي رسم بياني مع تنبيهاتك الخاصة، فلا تحتاج إلى الجلوس أمام الشاشة.\n\nجرّبه 7 أيام مجانًا وبدون بطاقة. أرسل هنا اسم المستخدم في TradingView ونكمل الباقي.', 'كيف يعمل'],
    ['هذه آخر رسالة، ولن أزعجك بعدها.\n\nأيامك السبعة مع Marshall Signal محفوظة ولا تنتهي صلاحية العرض. عندما يتوفر لديك الوقت، أرسل اسم المستخدم في TradingView.\n\nالتطبيق والمؤشرات المجانية تبقى لك.', 'افتح التطبيق']
  ],
  trial: [
    ['هل نجحت في وضع Marshall Signal على الرسم البياني؟\n\nاضغط زرًا: إذا نعم سأخبرك بالخطوة التالية، وإذا لا سنساعدك فورًا.', 'كيف تقرأ الإشارة'],
    ['اليوم عن الأهداف. أغلى خطأ هو الاحتفاظ بالصفقة كاملة ومشاهدة الربح يتحول إلى صفر.\n\nوصل السعر إلى TP1: أغلق جزءًا وانقل الوقف إلى سعر الدخول. اترك الباقي يتجه نحو TP2. تغيّر الاتجاه قبل ذلك؟ اخرج.', 'افتح الرسم'],
    ['فلتر واحد يزيل كثيرًا من الصفقات الضعيفة: الإطار الزمني الأكبر.\n\nقبل الصفقة افتح 4h. إذا كانت إشارة 15m أو 1h في الاتجاه نفسه فهي أكثر هدوءًا. عكسه؟ خذ حجمًا أصغر أو تجاوزها.\n\nولا تتداول في السوق العرضي.', 'اتجاه 4h'],
    ['وصلنا إلى منتصف الفترة التجريبية. كيف وجدت Marshall Signal؟\n\nضغطة واحدة ونعرف كيف نساعدك.', ''],
    ['ثلاثة أيام بدون Marshall Signal. قررت عدم المتابعة، ويهمنا أن نفهم السبب.\n\nما الذي أوقفك؟', 'اشترك في Pro'],
    ['هذه آخر رسالة مني. يمكنك العودة في أي وقت باسم المستخدم نفسه.\n\nالتطبيق يعمل كما كان: السوق والرسم والحاسبة متاحة لك.', 'قارن الخطط']
  ],
  pay: [
    ['اطّلعت على Marshall Pro. هل لديك أسئلة عن الدفع أو المدة أو المؤشرات؟ اسأل هنا مباشرة، يرد عليك شخص حقيقي.\n\nما زلت تختار؟ هذه المؤشرات الخمسة مع أمثلة.', 'شاهد المؤشرات الخمسة'],
    ['التردد قبل الشراء طبيعي. إذا لم تجرّب Marshall Signal بعد، ابدأ بـ 7 أيام مجانية: أرسل اسم المستخدم في TradingView وتأكد بنفسك.\n\nلن أذكّرك بـ Pro مرة أخرى.', 'قارن الخطط']
  ],
  paid: [
    ['لديك الآن المؤشرات الخمسة. لا تضعها كلها على الرسم دفعة واحدة، ابدأ باثنين.\n\nStructure SMC يوضح اتجاه السوق، وMarshall Signal يعطي الدخول في هذا الاتجاه. ثم أضف Marshall Pro لترى هل يوجد حجم خلف الدخول.', 'ماذا يفعل كل مؤشر'],
    ['حتى لا تجلس أمام الرسم، أنشئ تنبيهات لرموزك. TradingView ثم Alerts، والشرط: مؤشر Marshall و"Any alert() function call".\n\nأما Clean Limit فيوضح أين تضع الأمر المعلّق مسبقًا.', 'كيف يعمل Clean Limit'],
    ['عشرة أيام مع Marshall Pro. هل كل شيء واضح؟ هل ينقصك شيء؟ اكتب هنا: بعض الأمور نجيب عنها فورًا، وبعضها يدخل في الإصدارات القادمة.', '']
  ]
};
const T = {
  ru: {
    hello: n => (n ? n + ', привет!' : 'Привет!') + ' Это Marshall Trade.\n\nПомогаем видеть сделку до входа: куда смотрит рынок, где вход, стоп и тейки.\n\nЧтобы не грузить лишним, один вопрос: как ты сейчас торгуешь?',
    hi: { new: 'Тогда начнём с простого. Открой рынок: там видно, есть ли сейчас сделка по BTC и ETH и куда она смотрит.\n\nЖёлтая линия: вход. Красная: стоп. Зелёные: где забирать прибыль. За минуту разберёшься.\n\nЗахочешь такое же на своём графике, дам на 7 дней бесплатно.',
      self: 'Тогда быстрее всего проверить на своём графике. Marshall Signal ставится на твой TradingView: любая монета, любой таймфрейм, свои оповещения.\n\n7 дней бесплатно, карта не нужна. Сравнишь со своими входами и сам решишь.',
      tool: 'Хорошо, значит, есть с чем сравнить. Marshall не заменяет твою систему, он показывает вход, стоп, объём блоков и структуру рядом с ней.\n\nПосмотри пять индикаторов с примерами. Или сразу поставь Marshall Signal на 7 дней и сравни на одном графике.' },
    ph: 'Ник TradingView, например Trader_123', qph: 'Напиши вопрос сюда',
    here: 'Хочешь 7 дней бесплатно? Напиши прямо сюда, в этот чат, свой ник TradingView.',
    trial: 'Отлично. Напиши прямо сюда, в поле внизу 👇, свой ник TradingView и отправь. Например: Trader_123\n\nГде его взять: в TradingView нажми на свой профиль, ник написан сверху. Бесплатного аккаунта достаточно.',
    had: 'Пробные 7 дней у тебя уже были, они даются один раз.\n\nЕсли тогда не успел нормально попробовать, напиши об этом сюда, разберёмся. А чтобы Marshall Signal остался на графике, есть Pro.',
    nick: n => 'Записал ник: ' + n + '\n\nОткроем Marshall Signal и сразу напишем сюда. Доступ даёт живой человек, поэтому не мгновенно.\n\nПлатить сейчас ничего не нужно. Понравится за 7 дней, переходи на Pro: все 5 индикаторов, ' + MONTH + ' в месяц или ' + YEAR + ' за год. Не понравится, доступ просто закроется.\n\nПока ждёшь, посмотри, как читать сигнал, тогда начнёшь сразу.',
    fix: 'Ошибся в нике? Просто пришли правильный.',
    pay: 'Marshall Pro: все 5 закрытых индикаторов, любая монета и таймфрейм, помощь с настройкой и новые версии.\n\nМесяц: ' + MONTH + '\nГод: ' + YEAR + ', это $82.5 в месяц вместо $150\n\nАвтосписания нет, продлеваешь сам. Какой срок берём?',
    askNick: t => 'Хорошо, ' + t + '.\n\nНа какой ник TradingView открыть доступ? Напиши его прямо сюда, в поле внизу 👇',
    sure: (t, n) => 'Хорошо, ' + t + '. Открываем на ник ' + n + '? Если другой, просто пришли его.\n\nИ последнее: в какой сети тебе удобно платить?',
    net: n => 'Ник записал: ' + n + '\n\nПоследний вопрос: в какой сети тебе удобно платить?',
    done: (t, n, w) => 'Всё записал.\n\nMarshall Pro: ' + t + '\nНик TradingView: ' + n + '\nОплата: ' + w + '\n\nДальше тебе напишут с аккаунта ' + SUPPORT + ' и пришлют кошелёк именно для этой сети. Никому другому от имени Marshall не плати.\n\nПереведёшь, нажми кнопку ниже, проверим и откроем все пять.',
    paidClaim: 'Спасибо! Проверяем поступление. Как увидим перевод, откроем доступ и я сразу напишу.\n\nЧтобы было быстрее, пришли сюда скриншот перевода. Ключи и пароли от кошелька никому не отправляй, мы их не просим.',
    open: (d, n) => 'Готово! Marshall Signal открыт' + (n ? ' для ' + n : '') + ' до ' + d + '.\n\n1. Открой график в TradingView\n2. «Индикаторы», раздел «По приглашению» (Invite-only)\n3. Нажми на Marshall Signal\n\nНе видно? Обнови страницу. Начни с 15м или 1ч, завтра подскажу, как поставить оповещение.',
    paid: d => 'Оплата пришла, спасибо! Marshall Pro активен до ' + d + '.\n\nВсе пять индикаторов уже в TradingView: «Индикаторы», раздел «По приглашению» (Invite-only). Завтра подскажу, с какой пары начать.',
    soonT: d => 'Пробный доступ к Marshall Signal закончится ' + d + '.\n\nПрижился на графике? Оставь его и добавь ещё четыре: блоки с объёмом, лимитки со стопом до 3%, карту структуры и возврат к большому объёму. ' + MONTH + ' в месяц или ' + YEAR + ' за год.\n\nАвтосписания нет. Ничего не сделаешь, доступ просто закроется.',
    endT: 'Пробные 7 дней закончились, доступ к Marshall Signal закрываем.\n\nХочешь оставить, оформи Pro, откроем на тот же ник. Приложение и бесплатные индикаторы остаются у тебя.',
    soonP: d => 'Marshall Pro активен до ' + d + '. Продли заранее, чтобы индикаторы не пропали с графика.',
    endP: 'Срок Marshall Pro закончился. Продлить можно в любой момент, индикаторы вернутся на тот же ник.',
    stop: 'Понял, сам больше не пишу. Если понадоблюсь, просто напиши сюда.',
    wa: 'Готово. Завтра пришлю первое: как читать сетап за минуту.\n\nВсего 4 коротких сообщения за 12 дней. Не понравится, напиши /stop.',
    ask: 'Спрашивай, я здесь. Про цену, оплату и установку отвечу сразу, остальное передам живому человеку.\n\nНик TradingView тоже пиши прямо сюда.',
    human: 'Передал твоё сообщение живому человеку, ответ придёт сюда.',
    nudge: { pick: 'Остановились на выборе срока. Если сомневаешься, начни с месяца: продлить или перейти на год можно в любой момент.\n\nЧто-то смущает? Спроси, отвечу.', nick: 'Остался один шаг: пришли ник TradingView, и передам заявку.\n\nНик видно в TradingView, если нажать на свой профиль.', net: 'Почти всё. Выбери, в какой сети удобно платить, и тебе пришлют кошелёк.', wait: 'Как с оплатой, всё понятно? Если не можешь разобраться с сетью или переводом, напиши сюда, поможем.\n\nУже перевёл? Нажми кнопку.', trial: 'Marshall Signal ждёт тебя, не хватает только ника TradingView. Пришли его одним сообщением, и откроем 7 дней бесплатно.' },
    t: { m: 'месяц, ' + MONTH, y: 'год, ' + YEAR },
    b: { new: 'Только начинаю', self: 'Торгую сам', tool: 'Уже есть свои индикаторы', app: '📈 Открыть рынок', trial: '🎁 7 дней бесплатно', pro: '⭐ Сравнить доступ', ind: '🧩 Пять индикаторов', read: '📘 Как читать сигнал', ch: '📣 Канал с разборами', buy: '⭐ Оформить Pro', m: 'Месяц, ' + MONTH, y: 'Год, ' + YEAR, first: 'Сначала 7 дней бесплатно', other: 'Другая', sent: '✅ Я перевёл', q: 'Задать вопрос', lang: '🌐 English / العربية' },
    kb: ['🎁 7 дней бесплатно', '⭐ Цены', '💬 Вопрос', '📈 Рынок'],
    menu: 'Меню теперь всегда внизу 👇',
    mk: 'Рынок сейчас: BTC, ETH и золото, куда смотрит тренд и где ближайшие уровни.',
    ins: ['Да, стоит ✅', 'Нет, помогите'],
    insY: 'Отлично! Теперь поставь оповещение, и сигнал сам тебя найдёт: в TradingView нажми на часы «Оповещения», создай новое, в условии выбери Marshall Signal и «Любой вызов функции alert()».\n\nНачни с 15м или 1ч и смотри, куда идёт 4ч.',
    insN: 'Сейчас разберёмся, я уже позвал живого человека.\n\nА пока проверь:\n1. Открой график в TradingView и нажми «Индикаторы»\n2. Раздел «По приглашению», там Marshall Signal\n3. Не видно? Обнови страницу и проверь, что вошёл под тем ником, который прислал\n\nНапиши сюда, на каком шаге застрял, или пришли скриншот.',
    mid: { like: 'Нравится 👍', unclear: 'Не понял, как работать', no: 'Не подошёл' },
    why: { price: 'Дорого', unclear: 'Не разобрался', few: 'Мало сделок', other: 'Другое' },
    midA: {
      like: 'Рады! Чтобы выжать из оставшихся дней больше, напиши, что торгуешь и на каком таймфрейме. Подскажем, как настроить под тебя.',
      unclear: 'Понял, разберём. Я позвал живого человека.\n\nНапиши, на чём застрял: вход, стоп, тейки или оповещения. Можно прислать скриншот графика.',
      no: 'Спасибо, что честно. Что именно не подошло: монета, таймфрейм, сами сигналы? Напиши пару слов, прочитает живой человек. Возможно, тебе ближе другой индикатор из пяти.' },
    whyA: {
      price: 'Понимаю. Если брать на год, выходит $82.5 в месяц вместо $150. Не время? Приложение и бесплатные индикаторы остаются у тебя, пользуйся.',
      unclear: 'Это поправимо. Я позвал живого человека, он напишет тебе сюда.\n\nРасскажи, что было непонятно, можно со скриншотом.',
      few: 'Бывает: Marshall Signal ждёт смены тренда, и на одной монете сигналы редкие. Если вернёшься, поставь оповещения сразу на несколько монет или возьми таймфрейм ниже, например 15м. Там сигналов больше, но и ложных тоже.\n\nНапиши, что торговал и на каком таймфрейме, посмотрим.',
      other: 'Напиши, что остановило. Одной строки достаточно, прочитает живой человек.' },
    langSet: 'Готово, дальше пишу по-русски. Приложение тоже откроется на русском.'
  },
  en: {
    hello: n => (n ? 'Hi, ' + n + '!' : 'Hi!') + ' This is Marshall Trade.\n\nWe help you see the trade before you enter: where the market points, entry, stop and targets.\n\nOne quick question: how do you trade now?',
    hi: { new: 'Let us start simple. Open the market: it shows if there is a BTC or ETH setup right now.\n\nYellow line: entry. Red: stop. Green: where to take profit.\n\nWant the same on your own chart? It is free for 7 days.',
      self: 'The fastest way is to check it on your own chart. Marshall Signal goes on your TradingView: any coin, any timeframe, your own alerts.\n\n7 days free, no card. Compare it with your entries and decide.',
      tool: 'Good, you have something to compare with. Marshall does not replace your system, it shows entry, stop, block volume and structure next to it.\n\nSee the five indicators, or put Marshall Signal on your chart for 7 days.' },
    ph: 'TradingView username, e.g. Trader_123', qph: 'Type your question here',
    here: 'Want 7 days free? Type your TradingView username right here in this chat.',
    trial: 'Great. Type your TradingView username right here, in the field below 👇, and send it. For example: Trader_123\n\nYou can see it in TradingView by opening your profile. A free account is enough.',
    had: 'You have already had the 7 free days, they are given once.\n\nIf you did not get to try it properly, tell me here. To keep Marshall Signal on your chart, there is Pro.',
    nick: n => 'Username saved: ' + n + '\n\nWe will open Marshall Signal and write here. A real person does it, so it may take a while.\n\nNothing to pay now. Like it after 7 days? Pro is all 5 indicators, ' + MONTH + ' a month or ' + YEAR + ' a year. Not for you? Access simply closes.\n\nMeanwhile, see how to read a signal.',
    fix: 'A typo? Just send the right one.',
    pay: 'Marshall Pro: all 5 closed indicators, any coin and timeframe, help with setup and new versions.\n\nMonth: ' + MONTH + '\nYear: ' + YEAR + ', that is $82.5 a month instead of $150\n\nNo auto-charge. Which term?',
    askNick: t => 'Good, ' + t + '.\n\nWhich TradingView username should we open? Type it right here, in the field below 👇',
    sure: (t, n) => 'Good, ' + t + '. Open it for ' + n + '? If not, just send another one.\n\nLast thing: which network is convenient for payment?',
    net: n => 'Username saved: ' + n + '\n\nLast question: which network is convenient for payment?',
    done: (t, n, w) => 'All saved.\n\nMarshall Pro: ' + t + '\nTradingView username: ' + n + '\nPayment: ' + w + '\n\nNext, ' + SUPPORT + ' will message you with a wallet for this network. Do not pay anyone else on behalf of Marshall.\n\nOnce you have paid, tap the button below.',
    paidClaim: 'Thank you! We are checking the payment. Once we see it, we open access and I will write right away.\n\nTo speed it up, send a screenshot of the transfer here. Never share wallet keys or passwords, we do not ask for them.',
    open: (d, n) => 'Done! Marshall Signal is open' + (n ? ' for ' + n : '') + ' until ' + d + '.\n\n1. Open a chart in TradingView\n2. Indicators, Invite-only scripts\n3. Click Marshall Signal\n\nNot there? Refresh the page. Start with 15m or 1h.',
    paid: d => 'Payment received, thank you! Marshall Pro is active until ' + d + '.\n\nAll five are in TradingView: Indicators, Invite-only scripts.',
    soonT: d => 'Your Marshall Signal trial ends on ' + d + '.\n\nWant to keep it? Pro adds four more indicators. ' + MONTH + ' a month or ' + YEAR + ' a year.\n\nNo auto-charge. Do nothing and access simply closes.',
    endT: 'The 7 free days are over and access to Marshall Signal is being closed.\n\nWant to keep it? Get Pro, same username. The app and free indicators stay with you.',
    soonP: d => 'Marshall Pro is active until ' + d + '. Renew in advance so the indicators stay on your chart.',
    endP: 'Your Marshall Pro has ended. You can renew any time, same username.',
    stop: 'Got it, I will not write first any more. You can always write here.',
    wa: 'Done. Tomorrow I will send the first one: how to read a setup in a minute.\n\nFour short messages over 12 days. Not for you? Send /stop.',
    ask: 'Ask away. Price, payment and setup I answer at once, the rest goes to a real person.\n\nYour TradingView username goes here too.',
    human: 'Passed your message to a real person, the answer will come here.',
    nudge: { pick: 'We stopped at choosing a term. Not sure? Start with a month, you can renew or switch to a year any time.\n\nAny doubts? Ask me.', nick: 'One step left: send your TradingView username and I will pass your request on.', net: 'Almost done. Choose the network for payment and you will get a wallet.', wait: 'Is everything clear with the payment? If the network or transfer is confusing, write here.\n\nAlready paid? Tap the button.', trial: 'Marshall Signal is waiting, only your TradingView username is missing. Send it and we open 7 days free.' },
    t: { m: 'a month, ' + MONTH, y: 'a year, ' + YEAR },
    b: { new: 'Just starting', self: 'I trade myself', tool: 'I have my own indicators', app: '📈 Open the market', trial: '🎁 7 days free', pro: '⭐ Compare plans', ind: '🧩 Five indicators', read: '📘 How to read a signal', ch: '📣 Channel with chart reviews', buy: '⭐ Get Pro', m: 'Month, ' + MONTH, y: 'Year, ' + YEAR, first: 'First 7 days free', other: 'Other', sent: '✅ I have paid', q: 'Ask a question', lang: '🌐 العربية / Русский' },
    kb: ['🎁 7 days free', '⭐ Prices', '💬 Ask', '📈 Market'],
    menu: 'The menu is always at the bottom now 👇',
    mk: 'The market now: BTC, ETH and gold, the trend and the nearest levels.',
    ins: ['Yes, it works ✅', 'No, help me'],
    insY: 'Great! Now create an alert and the signal will find you: in TradingView open Alerts, create one, choose Marshall Signal and "Any alert() function call".\n\nStart with 15m or 1h and check where 4h is going.',
    insN: 'Let us sort it out, I have already called a real person.\n\nMeanwhile check:\n1. Open a chart in TradingView and tap Indicators\n2. Go to Invite-only scripts, Marshall Signal is there\n3. Cannot see it? Refresh the page and check you are logged in with the username you sent\n\nWrite here which step you are stuck on, or send a screenshot.',
    mid: { like: 'I like it 👍', unclear: 'Not sure how to use it', no: 'Not for me' },
    why: { price: 'Too expensive', unclear: 'Did not figure it out', few: 'Too few trades', other: 'Something else' },
    midA: {
      like: 'Glad to hear it! To get more from the days left, tell us what you trade and on which timeframe. We will suggest how to set it up for you.',
      unclear: 'Got it, we will sort it out. I have called a real person.\n\nTell us where you are stuck: entry, stop, targets or alerts. A screenshot of the chart helps.',
      no: 'Thanks for being honest. What did not fit: the coin, the timeframe, the signals themselves? Write a few words, a real person will read them. Another of the five indicators may suit you better.' },
    whyA: {
      price: 'I understand. On the yearly plan it comes to $82.5 a month instead of $150. Not the right time? The app and the free indicators stay with you.',
      unclear: 'That can be fixed. I have called a real person who will write to you here.\n\nTell us what was unclear, a screenshot helps.',
      few: 'It happens: Marshall Signal waits for a trend change, so signals on a single coin are rare. If you come back, set alerts on several coins or take a lower timeframe, for example 15m. It gives more signals, and more false ones too.\n\nTell us what you traded and on which timeframe, we will take a look.',
      other: 'Tell us what stopped you. One line is enough, a real person will read it.' },
    langSet: 'Done, I will write in English from now on. The app opens in English too.'
  },
  ar: {
    hello: n => (n ? 'مرحبًا ' + n + '!' : 'مرحبًا!') + ' هنا Marshall Trade.\n\nنساعدك على رؤية الصفقة قبل الدخول: إلى أين يتجه السوق، وأين الدخول والوقف والأهداف.\n\nسؤال واحد سريع: كيف تتداول الآن؟',
    hi: { new: 'لنبدأ بالبسيط. افتح السوق: ترى فيه الذهب وBTC وETH، الاتجاه وأقرب المستويات. وعلى العملات الرقمية ترى أيضًا الصفقة الحالية.\n\nالخط الأصفر: الدخول. الأحمر: الوقف. الأخضر: أين تأخذ الربح.\n\nتريد الشيء نفسه على رسمك؟ مجانًا لمدة 7 أيام.',
      self: 'أسرع طريقة هي أن تختبره على رسمك. Marshall Signal يعمل على حسابك في TradingView: أي رمز وأي إطار زمني مع تنبيهاتك الخاصة.\n\n7 أيام مجانًا وبدون بطاقة. قارنه بنقاط دخولك ثم قرّر.',
      tool: 'جيد، لديك ما تقارن به. Marshall لا يستبدل نظامك، بل يوضح بجانبه الدخول والوقف وحجم المناطق والهيكل.\n\nشاهد المؤشرات الخمسة، أو ضع Marshall Signal على رسمك لمدة 7 أيام.' },
    ph: 'اسم المستخدم في TradingView، مثل Trader_123', qph: 'اكتب سؤالك هنا',
    here: 'تريد 7 أيام مجانًا؟ اكتب اسم المستخدم في TradingView هنا في هذه المحادثة.',
    trial: 'ممتاز. اكتب اسم المستخدم في TradingView هنا، في الحقل أدناه 👇، ثم أرسله. مثال: Trader_123\n\nتجده في ملفك الشخصي داخل TradingView. الحساب المجاني يكفي.',
    had: 'حصلت سابقًا على الأيام السبعة المجانية، وهي تُمنح مرة واحدة.\n\nإذا لم تتمكن من تجربته جيدًا، أخبرني هنا. ولإبقاء Marshall Signal على رسمك يوجد Pro.',
    nick: n => 'تم حفظ اسم المستخدم: ' + n + '\n\nسنفتح لك Marshall Signal ونكتب لك هنا. يقوم بذلك شخص حقيقي، لذلك قد يستغرق بعض الوقت.\n\nلا تدفع شيئًا الآن. أعجبك بعد 7 أيام؟ Pro يشمل المؤشرات الخمسة: ' + MONTH + ' في الشهر أو ' + YEAR + ' في السنة. لم يناسبك؟ يُغلق الوصول فقط.\n\nفي هذه الأثناء، شاهد كيف تقرأ الإشارة.',
    fix: 'أخطأت في الاسم؟ أرسل الاسم الصحيح فقط.',
    pay: 'Marshall Pro: المؤشرات الخمسة المغلقة، أي رمز وأي إطار زمني، مع المساعدة في الضبط والإصدارات الجديدة.\n\nالشهر: ' + MONTH + '\nالسنة: ' + YEAR + '، أي $82.5 في الشهر بدلًا من $150\n\nلا يوجد خصم تلقائي. أي مدة تختار؟',
    askNick: t => 'حسنًا، ' + t + '.\n\nلأي اسم مستخدم في TradingView نفتح الوصول؟ اكتبه هنا في الحقل أدناه 👇',
    sure: (t, n) => 'حسنًا، ' + t + '. نفتحه لاسم المستخدم ' + n + '؟ إذا كان غيره فأرسله.\n\nآخر سؤال: أي شبكة تناسبك للدفع؟',
    net: n => 'تم حفظ اسم المستخدم: ' + n + '\n\nآخر سؤال: أي شبكة تناسبك للدفع؟',
    done: (t, n, w) => 'تم حفظ كل شيء.\n\nMarshall Pro: ' + t + '\nاسم المستخدم في TradingView: ' + n + '\nالدفع: ' + w + '\n\nسيراسلك الآن الحساب ' + SUPPORT + ' ويرسل لك المحفظة الخاصة بهذه الشبكة. لا تدفع لأي شخص آخر باسم Marshall.\n\nبعد التحويل اضغط الزر أدناه.',
    paidClaim: 'شكرًا لك! نتحقق من وصول المبلغ. عندما نراه نفتح الوصول وأكتب لك فورًا.\n\nلتسريع الأمر أرسل هنا صورة التحويل. لا ترسل لأحد مفاتيح المحفظة أو كلمات المرور، نحن لا نطلبها.',
    open: (d, n) => 'تم! Marshall Signal مفتوح' + (n ? ' لاسم المستخدم ' + n : '') + ' حتى ' + d + '.\n\n1. افتح الرسم البياني في TradingView\n2. اختر Indicators ثم Invite-only scripts\n3. اضغط Marshall Signal\n\nلا تراه؟ حدّث الصفحة. ابدأ بـ 15m أو 1h.',
    paid: d => 'وصل المبلغ، شكرًا لك! Marshall Pro فعّال حتى ' + d + '.\n\nالمؤشرات الخمسة موجودة في TradingView: اختر Indicators ثم Invite-only scripts.',
    soonT: d => 'تنتهي تجربتك لـ Marshall Signal في ' + d + '.\n\nتريد الاحتفاظ به؟ Pro يضيف أربعة مؤشرات أخرى. ' + MONTH + ' في الشهر أو ' + YEAR + ' في السنة.\n\nلا يوجد خصم تلقائي. إذا لم تفعل شيئًا يُغلق الوصول فقط.',
    endT: 'انتهت الأيام السبعة المجانية، ونغلق الوصول إلى Marshall Signal.\n\nتريد الاحتفاظ به؟ اشترك في Pro وسنفتحه لاسم المستخدم نفسه. التطبيق والمؤشرات المجانية تبقى لك.',
    soonP: d => 'Marshall Pro فعّال حتى ' + d + '. جدّد مسبقًا حتى تبقى المؤشرات على رسمك.',
    endP: 'انتهت مدة Marshall Pro. يمكنك التجديد في أي وقت باسم المستخدم نفسه.',
    stop: 'حسنًا، لن أراسلك بعد الآن من تلقاء نفسي. يمكنك الكتابة هنا في أي وقت.',
    wa: 'تم. غدًا أرسل لك الرسالة الأولى: كيف تقرأ الصفقة في دقيقة.\n\nأربع رسائل قصيرة خلال 12 يومًا. لا تريدها؟ أرسل /stop.',
    ask: 'تفضل بسؤالك. عن السعر والدفع والتركيب أجيب فورًا، والباقي أنقله إلى شخص حقيقي.\n\nواسم المستخدم في TradingView اكتبه هنا أيضًا.',
    human: 'نقلت رسالتك إلى شخص حقيقي، وسيصلك الرد هنا.',
    nudge: { pick: 'توقفنا عند اختيار المدة. لست متأكدًا؟ ابدأ بشهر، ويمكنك التجديد أو الانتقال إلى السنة في أي وقت.\n\nلديك شك؟ اسألني.', nick: 'بقيت خطوة واحدة: أرسل اسم المستخدم في TradingView وسأنقل طلبك.', net: 'كدنا ننتهي. اختر شبكة الدفع وستصلك المحفظة.', wait: 'هل كل شيء واضح بخصوص الدفع؟ إذا لم تكن الشبكة أو التحويل واضحًا فاكتب هنا.\n\nدفعت بالفعل؟ اضغط الزر.', trial: 'Marshall Signal بانتظارك، ينقصنا فقط اسم المستخدم في TradingView. أرسله ونفتح لك 7 أيام مجانًا.' },
    t: { m: 'شهر، ' + MONTH, y: 'سنة، ' + YEAR },
    b: { new: 'أبدأ الآن', self: 'أتداول بنفسي', tool: 'لدي مؤشراتي الخاصة', app: '📈 افتح السوق', trial: '🎁 7 أيام مجانًا', pro: '⭐ قارن الخطط', ind: '🧩 المؤشرات الخمسة', read: '📘 كيف تقرأ الإشارة', ch: '📣 قناة التحليلات', buy: '⭐ اشترك في Pro', m: 'شهر، ' + MONTH, y: 'سنة، ' + YEAR, first: 'أولًا 7 أيام مجانًا', other: 'شبكة أخرى', sent: '✅ قمت بالتحويل', q: 'اطرح سؤالًا', lang: '🌐 English / Русский' },
    kb: ['🎁 7 أيام مجانًا', '⭐ الأسعار', '💬 سؤال', '📈 السوق'],
    menu: 'القائمة الآن دائمًا في الأسفل 👇',
    mk: 'السوق الآن: BTC وETH والذهب، الاتجاه وأقرب المستويات.',
    ins: ['نعم، يعمل ✅', 'لا، ساعدوني'],
    insY: 'ممتاز! أنشئ الآن تنبيهًا وستصلك الإشارة وحدها: في TradingView افتح Alerts وأنشئ تنبيهًا، واختر Marshall Signal ثم "Any alert() function call".\n\nابدأ بـ 15m أو 1h وانظر إلى اتجاه 4h.',
    insN: 'سنحل الأمر الآن، وقد أبلغت شخصًا حقيقيًا.\n\nفي هذه الأثناء تحقق:\n1. افتح الرسم البياني في TradingView واضغط Indicators\n2. اختر Invite-only scripts وستجد Marshall Signal\n3. لا تراه؟ حدّث الصفحة وتأكد أنك دخلت بالاسم الذي أرسلته\n\nاكتب هنا في أي خطوة توقفت، أو أرسل صورة للشاشة.',
    mid: { like: 'أعجبني 👍', unclear: 'لم أفهم طريقة العمل', no: 'لم يناسبني' },
    why: { price: 'السعر مرتفع', unclear: 'لم أفهمه', few: 'الصفقات قليلة', other: 'سبب آخر' },
    midA: {
      like: 'يسعدنا ذلك! لتستفيد أكثر من الأيام المتبقية، اكتب ماذا تتداول وعلى أي إطار زمني، وسنقترح عليك الضبط المناسب.',
      unclear: 'فهمت، سنحل الأمر. لقد أبلغت شخصًا حقيقيًا.\n\nاكتب أين توقفت: الدخول أو الوقف أو الأهداف أو التنبيهات. يمكنك إرسال صورة للرسم البياني.',
      no: 'شكرًا على صراحتك. ما الذي لم يناسبك: العملة أم الإطار الزمني أم الإشارات نفسها؟ اكتب بضع كلمات وسيقرؤها شخص حقيقي. ربما يناسبك مؤشر آخر من الخمسة.' },
    whyA: {
      price: 'أفهمك. في الاشتراك السنوي يصبح السعر $82.5 في الشهر بدلًا من $150. ليس الوقت المناسب؟ التطبيق والمؤشرات المجانية تبقى لك.',
      unclear: 'يمكن حل ذلك. لقد أبلغت شخصًا حقيقيًا وسيكتب لك هنا.\n\nأخبرنا ما الذي لم يكن واضحًا، ويمكنك إرسال صورة.',
      few: 'هذا يحدث: ينتظر Marshall Signal تغيّر الاتجاه، لذلك تكون الإشارات على عملة واحدة نادرة. إذا عدت، أضف تنبيهات لعدة عملات أو اختر إطارًا أصغر مثل 15m، ففيه إشارات أكثر، وإشارات خاطئة أكثر أيضًا.\n\nاكتب ماذا تداولت وعلى أي إطار زمني وسننظر في الأمر.',
      other: 'اكتب ما الذي أوقفك. سطر واحد يكفي وسيقرؤه شخص حقيقي.' },
    langSet: 'تم، سأكتب لك بالعربية من الآن. والتطبيق يُفتح بالعربية أيضًا.'
  }
};
const web = (text, tab) => ({ text, web_app: { url: APP + '?lang=' + (/[А-Яа-я]/.test(text) ? 'ru' : /[\u0600-\u06FF]/.test(text) ? 'ar' : 'en') + (tab ? '&tab=' + tab : '') } });
const cb = (text, data) => ({ text, callback_data: data });
const rows = (...r) => ({ reply_markup: { inline_keyboard: r } });
const K = {
  hello: L => rows([cb(L.b.new, 'hi:new'), cb(L.b.self, 'hi:self')], [cb(L.b.tool, 'hi:tool')], [web(L.b.app)], [{ text: L.b.ch, url: CHANNEL }], [cb(L.b.lang, 'lang')]),
  new: L => rows([web(L.b.app)], [cb(L.b.trial, 'trial')]),
  self: L => rows([cb(L.b.trial, 'trial')], [web(L.b.read, 'signal')]),
  tool: L => rows([web(L.b.ind, 'ind')], [cb(L.b.trial, 'trial')]),
  buy: L => rows([cb(L.b.buy, 'pay')], [web(L.b.pro, 'pro')]),
  term: (L, had) => rows([cb(L.b.m, 'term:m'), cb(L.b.y, 'term:y')], ...(had ? [] : [[cb(L.b.first, 'trial')]]), [web(L.b.ind, 'ind'), cb(L.b.q, 'q')]),
  net: L => rows([cb('USDT TRC20', 'net:USDT TRC20'), cb('USDT BEP20', 'net:USDT BEP20')], [cb('USDT TON', 'net:USDT TON'), cb(L.b.other, 'net:other')]),
  sent: L => rows([cb(L.b.sent, 'sent')], [cb(L.b.q, 'q')])
};

// Готовые ответы на частые вопросы. Всё, что не узнали, уходит живому человеку
const FAQ = [
  [/(куда|где|как).{0,25}(ник\b|ник$|ник[ауо]?[\s?.,!]|писать|прислать|отправ|вписать|ввести|найти.{0,8}ник)|where.{0,30}(username|nick|send|write|type)|أين.{0,25}(اسم|أكتب|أرسل)/i, 'Прямо сюда, в этот чат. Нажми на поле внизу, напиши свой ник TradingView и отправь. Например: Trader_123\n\nНик видно в TradingView: нажми на свой профиль, он написан сверху.', 'Right here, in this chat. Tap the field below, type your TradingView username and send it. For example: Trader_123\n\nYou can see it in TradingView by opening your profile.', 'هنا في هذه المحادثة. اضغط على الحقل أدناه واكتب اسم المستخدم في TradingView ثم أرسله. مثال: Trader_123\n\nتجده في ملفك الشخصي داخل TradingView.', 'nick'],
  [/гарант|заработа|прибыл|доходн|сколько.{0,12}можно.{0,12}(поднять|сделать)|profit|guarantee|earn|ربح|أرباح|ضمان|مضمون/i, 'Честно: прибыль никто не гарантирует, и стопы будут. Marshall показывает, где вход, где идея сломалась и куда цена может дойти. Решение и размер риска остаются за тобой.\n\nПоэтому сначала 7 дней бесплатно: увидишь на своих монетах, подходит ли он тебе.', 'Honestly: nobody guarantees profit and there will be stops. Marshall shows the entry, where the idea is broken and where price may go. The decision and risk are yours.\n\nThat is why the first 7 days are free.', 'بصراحة: لا أحد يضمن الربح، وستكون هناك خسائر. يوضح Marshall أين الدخول، وأين تفشل الفكرة، وإلى أين قد يصل السعر. القرار والمخاطرة عليك.\n\nلذلك أول 7 أيام مجانية.', 'trial'],
  [/скид|промокод|дорог|дешевл|discount|expensive|خصم|غالي|أرخص|تخفيض/i, 'Самый выгодный вариант: год за ' + YEAR + ', это $82.5 в месяц вместо $150.\n\nА чтобы не платить вслепую, сначала возьми 7 дней бесплатно.', 'The best value is a year for ' + YEAR + ', that is $82.5 a month instead of $150.\n\nTo avoid paying blindly, take 7 free days first.', 'أفضل قيمة هي السنة بسعر ' + YEAR + '، أي $82.5 في الشهر بدلًا من $150.\n\nوحتى لا تدفع دون تجربة، خذ 7 أيام مجانية أولًا.', 'pay'],
  [/цен[аыуе]|стоит|стоимост|сколько (стоит|плат)|почём|почем|тариф|price|cost|how much|سعر|بكم|كم (يكلف|الاشتراك)|تكلفة/i, 'Месяц стоит ' + MONTH + ', год ' + YEAR + ', это $82.5 в месяц. Внутри все 5 закрытых индикаторов, новые версии и помощь с настройкой.\n\nПервые 7 дней Marshall Signal бесплатно.', 'A month is ' + MONTH + ', a year is ' + YEAR + '. All 5 closed indicators, new versions and help with setup.\n\nThe first 7 days of Marshall Signal are free.', 'الشهر ' + MONTH + ' والسنة ' + YEAR + '. يشمل المؤشرات الخمسة المغلقة والإصدارات الجديدة والمساعدة في الضبط.\n\nأول 7 أيام من Marshall Signal مجانية.', 'pay'],
  [/как.{0,10}(оплат|платить)|карт(ой|у|а|е)\b|крипт|usdt|trc|bep|кошел|how.{0,8}pay|card|wallet|(كيف|طريقة).{0,12}(ادفع|أدفع|الدفع)|محفظة|بطاقة/i, 'Оплата криптовалютой. Выбираешь срок и сеть, потом тебе пишут с ' + SUPPORT + ' и присылают кошелёк. Автосписания нет.\n\nЕсли крипты пока нет, напиши об этом, живой человек подскажет, что можно сделать.', 'Payment is in crypto. You choose the term and network, then ' + SUPPORT + ' sends you a wallet. No auto-charge.', 'الدفع بالعملات الرقمية. تختار المدة والشبكة ثم يرسل لك ' + SUPPORT + ' المحفظة. لا يوجد خصم تلقائي.\n\nليس لديك عملات رقمية؟ اكتب ذلك هنا وسيخبرك شخص حقيقي بما يمكن فعله.', 'pay'],
  [/как.{0,15}(постав|установ|добав|подключ|найти)|не (вижу|видно|могу найти)|где (он|индикатор)|install|where.{0,10}indicator|(كيف|طريقة).{0,15}(أضيف|تركيب|تثبيت|أجد)|لا (أرى|أجد)/i, 'Когда доступ открыт: график в TradingView, «Индикаторы», раздел «По приглашению» (Invite-only), нажми на Marshall. Не видно, обнови страницу и проверь, что вошёл под тем ником, который прислал.\n\nНе получилось? Напиши свой ник, проверим.', 'Once access is open: TradingView chart, Indicators, Invite-only scripts, click Marshall. Not there? Refresh and check that you are logged in with the username you sent.', 'عندما يُفتح الوصول: الرسم البياني في TradingView، ثم Indicators، ثم Invite-only scripts، واضغط Marshall. لا تراه؟ حدّث الصفحة وتأكد أنك دخلت باسم المستخدم الذي أرسلته.', 'read'],
  [/оповещ|уведомл|алерт|alert|notif|تنبيه|إشعار/i, 'В TradingView нажми на часы «Оповещения», создай новое, в условии выбери Marshall Signal и «Любой вызов функции alert()». Отметь «Уведомление в приложении», и сигнал придёт на телефон.', 'In TradingView open Alerts, create one, choose Marshall Signal and "Any alert() function call". Tick app notifications and it comes to your phone.', 'في TradingView افتح Alerts وأنشئ تنبيهًا واختر Marshall Signal ثم "Any alert() function call". فعّل إشعارات التطبيق وستصلك الإشارة على الهاتف.', 'read'],
  [/таймфрейм|какой тф|на каком (тф|тайм)|timeframe|إطار|فريم/i, 'Marshall Signal: 15м, 30м и 1ч. На 5м сигналов много, и комиссия съедает результат. Перед входом посмотри, куда смотрит 4ч.', 'Marshall Signal: 15m, 30m and 1h. On 5m there are many signals and fees eat the result. Check where 4h points first.', 'Marshall Signal: الأفضل 15m و30m و1h. على 5m الإشارات كثيرة والرسوم تأكل النتيجة. انظر أولًا إلى اتجاه 4h.', 'read'],
  [/(какие|на каких) (монет|пар)|форекс|акци[ия]|золот|which coins|forex|stocks|gold|ذهب|الذهب|فوركس|أسهم|أي عمل/i, 'На TradingView Marshall ставится на любой график, но делали и проверяли его на крипте.\n\nНа золоте он лучше всего показал себя на 1ч, когда 4ч смотрит туда же. Проверка пока короткая: 5 месяцев, 50 сделок, прибыль это не обещает. На мелких таймфреймах без этого фильтра он там был в минусе. На других рынках сначала посмотри на демо.', 'On TradingView Marshall goes on any chart, but it was built and tested on crypto.\n\nOn gold it did best on 1h when 4h points the same way. The test is still short: 5 months, 50 trades, no promise of profit. On small timeframes without this filter it lost there. Try other markets on a demo first.', 'في TradingView يعمل Marshall على أي رسم بياني، لكنه بُني واختُبر على العملات الرقمية. على الذهب كانت أفضل نتيجة على 1h عندما يكون 4h في الاتجاه نفسه. الاختبار ما زال قصيرًا: 5 أشهر و50 صفقة، ولا يعد ذلك بالربح. وعلى الأطر الصغيرة بدون هذا الفلتر كانت النتيجة سلبية.', 'trial'],
  [/платн.{0,15}tradingview|tradingview.{0,15}(платн|бесплатн)|подписк.{0,12}tradingview|(tradingview|تريدنج).{0,15}مدفوع/i, 'Платный TradingView не нужен, на бесплатном всё работает. Платный даёт больше оповещений и индикаторов на одном графике.', 'No paid TradingView needed. A paid plan only gives more alerts and indicators per chart.', 'لا تحتاج إلى TradingView مدفوع. الاشتراك المدفوع يعطي فقط تنبيهات ومؤشرات أكثر على الرسم الواحد.', 'trial'],
  [/обман|развод|мошен|scam|почему.{0,10}довер|نصب|احتيال|ثقة/i, 'Правильно, что спрашиваешь. Поэтому первые 7 дней бесплатно, без карты и списаний. Ключей и паролей мы не просим, деньги в управление не берём. Лично пишут только с ' + SUPPORT + '.', 'Good question. That is why the first 7 days are free, no card. We never ask for keys or passwords and do not manage money. Only ' + SUPPORT + ' writes personally.', 'سؤال في محله. لذلك أول 7 أيام مجانية وبدون بطاقة. لا نطلب المفاتيح أو كلمات المرور ولا ندير الأموال. يراسلك شخصيًا الحساب ' + SUPPORT + ' فقط.', 'trial']
];

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const lang = u => (/^(ru|uk|be|kk)/.test(u.language_code || '') ? 'ru' : /^ar/.test(u.language_code || '') ? 'ar' : 'en');
const date = (t, l) => new Date(t + 7 * HOUR).toLocaleDateString({ ru: 'ru-RU', en: 'en-GB', ar: 'ar-AE-u-nu-latn' }[l], { day: 'numeric', month: 'long', ...(t - Date.now() > 300 * DAY ? { year: 'numeric' } : {}), timeZone: 'UTC' });
function findNick(text, asked) {
  const t = text.trim();
  let m = t.match(/tradingview\.com\/u\/([A-Za-z0-9_.-]{2,40})/i); if (m) return m[1];
  m = t.match(/(?:ник|nick(?:name)?|username)(?:\s*:\s*|\s+[:\-]?\s*)@?([A-Za-z0-9_.-]{3,40})\s*$/i); if (m) return m[1];
  m = t.match(/^@?([A-Za-z0-9_.-]{3,40})$/);
  return m && (asked || /[0-9_A-Z]/.test(m[1])) && !/^(hi|hello|hey|yes|no|ok|okay|thanks|thank|start|help|trial|price|usdt|trc20|bep20|ton)$/i.test(m[1]) ? m[1] : null;
}
const WALLET = /\b(T[1-9A-HJ-NP-Za-km-z]{33}|0x[0-9a-fA-F]{40}|bc1[0-9a-z]{25,62}|[13][1-9A-HJ-NP-Za-km-z]{25,34}|[EU]Q[\w-]{46}|[1-9A-HJ-NP-Za-km-z]{43,44})\b/;

// меню всегда под полем ввода, в самом поле подсказка, что писать
const field = (L, t) => ({ reply_markup: { keyboard: [[{ text: L.kb[0] }, { text: L.kb[1] }], [{ text: L.kb[2] }, { text: L.kb[3] }]], resize_keyboard: true, is_persistent: true, input_field_placeholder: t || L.ph } });
const MENU = {}; for (const l in T) T[l].kb.forEach((x, i) => { MENU[x] = ['trial', 'pay', 'question', 'market'][i]; });

class Bot {
  constructor(env, now) { this.env = env; this.now = now || Date.now(); this.api = (env.TG_API || 'https://api.telegram.org') + '/bot' + env.TELEGRAM_BOT_TOKEN + '/'; }
  async call(method, body) {
    for (let i = 0; i < 3; i++) {
      const j = await (await fetch(this.api + method, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) })).json();
      if (j.ok) return j.result;
      if (j.error_code === 429 && i < 2) { await new Promise(f => setTimeout(f, Math.min(8, (j.parameters && j.parameters.retry_after) || 1) * 1000)); continue; }
      throw Object.assign(new Error(method + ': ' + j.error_code), { code: j.error_code });
    }
  }
  say(chat, text, extra) { return this.call('sendMessage', { chat_id: chat, text, link_preview_options: { is_disabled: true }, ...extra }); }
  async get(id) { const r = await this.env.DB.prepare('SELECT v FROM people WHERE id = ?').bind(String(id)).first(); return r ? JSON.parse(r.v) : {}; }
  put(id, p) { return this.env.DB.prepare('INSERT INTO people (id, v) VALUES (?1, ?2) ON CONFLICT (id) DO UPDATE SET v = ?2').bind(String(id), JSON.stringify(p)).run(); }

  card(u, p, head, extra, kind) {
    const who = '<a href="tg://user?id=' + u.id + '">' + esc([u.first_name, u.last_name].filter(Boolean).join(' ') || 'без имени') + '</a>' + (u.username ? ' (@' + esc(u.username) + ')' : '');
    const info = [p.nick && 'Ник TradingView: <code>' + esc(p.nick) + '</code>', p.want && 'Срок: ' + T.ru.t[p.want], p.net && 'Сеть: ' + (/^USDT/.test(p.net) ? esc(p.net) : 'другая, обсудить лично'), p.inst && 'Индикатор поставил: ' + p.inst, p.mood && 'Середина пробного: ' + T.ru.mid[p.mood].toLowerCase(), p.why && 'Не купил: ' + T.ru.why[p.why].toLowerCase(), p.src && 'Пришёл из: ' + p.src, p.who && 'О себе: ' + T.ru.b[p.who].toLowerCase(), p.trial && 'Пробный: ' + (p.trial > this.now ? 'до ' : 'был, закончился ') + date(p.trial, 'ru'), p.paid && 'Pro: ' + (p.paid > this.now ? 'до ' : 'закончился ') + date(p.paid, 'ru')].filter(Boolean);
    const btn = kind === 'trial' ? [[cb('✅ Доступ открыл, 7 дней', 'a:trial:7:' + u.id)], [cb('3 дня', 'a:trial:3:' + u.id), cb('Оплатил месяц', 'a:paid:1:' + u.id)]] : kind === 'pay' ? [[cb('💰 Оплатил месяц', 'a:paid:1:' + u.id), cb('💰 Оплатил год', 'a:paid:12:' + u.id)]] : null;
    return this.say(ADMIN, head + '\nОт: ' + who + ', язык ' + ({ en: 'английский', ar: 'арабский' }[p.l] || 'русский') + ' (Telegram: ' + esc(u.language_code || '?') + ')' + (info.length ? '\n' + info.join('\n') : '') + (extra || '') + '\n\nОтветь на это сообщение, и ответ уйдёт человеку.\nid:' + u.id, { parse_mode: 'HTML', ...(btn ? { reply_markup: { inline_keyboard: btn } } : {}) });
  }

  // Шаг воронки: start, trial (ждём ник), pick (выбирает срок), nick (ник для Pro), net (сеть), wait (ждём оплату)
  async action(u, chat, act, p) {
    const sw = act.match(/^lang:(ru|en|ar)$/);
    if (sw) { p.lang = p.l = sw[1]; await this.put(u.id, p); const N = T[p.l]; const fresh = p.ask || p.step === 'start' && !p.hi; p.hi = 1; delete p.ask; await this.put(u.id, p);
      await this.say(chat, fresh ? N.menu : N.langSet, field(N, N.qph)); return !fresh && p.step && p.step !== 'start' ? null : this.say(chat, N.hello(u.first_name), K.hello(N)); }
    const ask = text => this.say(chat, text, rows([cb('English', 'lang:en'), cb('العربية', 'lang:ar')], [cb('Русский', 'lang:ru')]));
    if (act === 'lang' || act === 'language') return ask('Language / اللغة / Язык');
    const L = T[p.l], go = s => { p.step = s; p.stepAt = this.now; p.nudged = 0; };
    const active = p.paid > this.now;
    if (act === 'start') {
      if (!p.step) go('start');
      if (!p.lang) p.ask = 1;
      await this.put(u.id, p);
      // новый человек сначала выбирает язык, дальше всё на нём
      if (!p.lang) return ask('Marshall Trade 👋\n\nChoose your language\nاختر لغتك\nВыбери язык');
      p.hi = 1; await this.put(u.id, p); await this.say(chat, L.menu, field(L, L.qph)); return this.say(chat, L.hello(u.first_name), K.hello(L));
    }
    if (act.startsWith('hi:')) { const w = act.slice(3); if (!L.hi[w]) return; p.who = w; await this.put(u.id, p); return this.say(chat, L.hi[w], K[w](L)); }
    if (act === 'trial') {
      if (p.trial) return this.say(chat, L.had, K.buy(L));
      if (p.wait) return this.say(chat, L.nick(p.nick), rows([web(L.b.read, 'signal')]));
      go('trial'); p.want = null; await this.put(u.id, p); return this.say(chat, L.trial, field(L));
    }
    if (act === 'pay') { if (!active) { go('pick'); p.payAt = this.now; p.sq = { ...p.sq, pay: 0 }; } await this.put(u.id, p); return this.say(chat, L.pay, K.term(L, p.trial || p.paid)); }
    if (act === 'term:m' || act === 'term:y' || act === 'pay_month' || act === 'pay_year') {
      const was = p.want, hot = p.hotAt || 0; p.want = /y/.test(act.split(/[:_]/)[1]) ? 'y' : 'm';
      // команда узнаёт о покупателе сразу, а не после выбора сети; повторные нажатия в течение часа не шумят
      const tell = p.want !== was || this.now - hot > HOUR; if (tell) p.hotAt = this.now;
      p.payAt = this.now; p.net = null; p.sq = { ...p.sq, pay: 0 };
      go(p.nick ? 'net' : 'nick'); await this.put(u.id, p);
      if (tell) await this.card(u, p, '⭐ Нажал «Оформить Pro», выбрал срок. Заявку ещё не закончил').catch(e => console.log('карточка не ушла: ' + e.message));
      return p.nick ? this.say(chat, L.sure(L.t[p.want], p.nick), K.net(L)) : this.say(chat, L.askNick(L.t[p.want]), field(L));
    }
    if (act.startsWith('net:')) {
      if (!p.want) return this.action(u, chat, 'pay', p);
      if (!p.nick) { go('nick'); await this.put(u.id, p); return this.say(chat, L.askNick(L.t[p.want]), field(L)); }
      p.net = act.slice(4) === 'other' ? { ru: 'другая, обсудим лично', en: 'other, to discuss', ar: 'شبكة أخرى، نتفق عليها' }[p.l] : act.slice(4).slice(0, 20);
      go('wait'); await this.put(u.id, p);
      await this.card(u, p, '💳 Покупает Marshall Pro', '\n\nНажми на имя, напиши с ' + SUPPORT + ' и дай кошелёк для этой сети.', 'pay');
      return this.say(chat, L.done(L.t[p.want], p.nick, p.net), K.sent(L));
    }
    if (act === 'sent') { p.step = 'check'; p.stepAt = this.now; await this.put(u.id, p); await this.card(u, p, '💰 Говорит, что перевёл. Проверь поступление в кошельке', '\n\nСначала деньги в кошельке, потом доступ.', 'pay'); return this.say(chat, L.paidClaim); }
    if (act === 'market') return this.say(chat, L.mk, rows([web(L.b.app)], [web(L.b.ind, 'ind')]));
    if (act === 'inst:yes') { p.inst = 'да'; await this.put(u.id, p); return this.say(chat, L.insY, rows([web(L.b.read, 'signal')])); }
    if (act === 'inst:no') {
      const twice = p.inst === 'нет'; p.inst = 'нет'; await this.put(u.id, p);
      if (!twice) await this.card(u, p, '🆘 Не получилось поставить индикатор. Напиши первым, пока человек не ушёл');
      return this.say(chat, L.insN, field(L, L.qph));
    }
    // два коротких опроса: в середине пробного и через три дня после него
    const poll = act.match(/^(mid|why):(\w+)$/);
    if (poll) {
      const [, k, v] = poll, f = k === 'mid' ? 'mood' : 'why'; if (!Object.hasOwn(T.ru[k], v)) return;
      const again = p[f] === v; p[f] = v; await this.put(u.id, p);
      if (!again) await this.card(u, p, (k === 'mid' ? (v === 'like' ? '👍' : '🆘') + ' Середина пробного: ' : '📉 Не купил: ') + T.ru[k][v].replace(' 👍', '').toLowerCase() + (v === 'like' ? '' : '. Напиши ему'));
      return this.say(chat, L[k + 'A'][v], v === 'price' ? K.buy(L) : v === 'no' ? rows([web(L.b.ind, 'ind')]) : field(L, L.qph));
    }
    if (act === 'stop') { p.mute = true; await this.put(u.id, p); return this.say(chat, L.stop); }
    if (act === 'q' || act === 'question' || act === 'paysupport') return this.say(chat, L.ask, field(L, L.qph));
    return this.action(u, chat, 'start', p);
  }

  async fromUser(m) {
    const u = m.from, p = await this.get(u.id), text = m.text || ''; p.l = p.lang || lang(u); const L = T[p.l];
    if (!p.lead) p.lead = this.now;
    if (p.seen && this.now - p.seen < 6e4) { if (++p.burst > 20) return this.put(u.id, p); } else { p.seen = this.now; p.burst = 1; }
    if (m.write_access_allowed) { p.mute = false; await this.put(u.id, p); return this.say(m.chat.id, L.wa, rows([web(L.b.app)], [cb(L.b.trial, 'trial')])); }
    const c = text.match(/^\/(\w+)(?:@\w+)?(?:\s+(\w+))?/);
    if (c) {
      // из приложения приходит, например, trial_en: действие и выбранный там язык
      const a = (c[1] === 'start' ? c[2] || 'start' : c[1]).match(/^(\w*?)(?:_(ru|en|ar))?$/); if (a[2]) p.lang = p.l = a[2];
      if (a[1] === 'tv') p.src = 'TradingView'; // ссылка из профиля: t.me/MarshallTradeBot?start=tv
      return this.action(u, m.chat.id, a[1] || 'start', p);
    }
    if (MENU[text]) return this.action(u, m.chat.id, MENU[text], p);
    const nick = text && findNick(text, p.step === 'trial' || p.step === 'nick');
    if (nick) {
      const buys = p.want && ['nick', 'net', 'wait'].includes(p.step); p.nick = nick;
      if (buys) {
        if (p.step === 'wait') { await this.put(u.id, p); await this.card(u, p, '✏️ Поменял ник в заявке на Pro', '', 'pay'); return this.say(m.chat.id, L.done(L.t[p.want], nick, p.net), K.sent(L)); }
        p.step = 'net'; p.stepAt = this.now; p.nudged = 0; await this.put(u.id, p); return this.say(m.chat.id, L.net(nick), K.net(L));
      }
      const active = p.paid > this.now || p.trial > this.now;
      p.step = 'done'; p.wait = !p.trial && !p.paid; p.nickAt = this.now; await this.put(u.id, p);
      await this.card(u, p, active ? '✏️ Поменял ник, доступ уже открыт' : p.trial ? '🟡 Прислал ник, пробный уже был' : '🟢 Хочет 7 дней бесплатно', active || p.trial ? '' : '\n\nОткрой нику Marshall Signal в TradingView и нажми кнопку.', 'trial');
      return p.trial && !active ? this.say(m.chat.id, L.had, K.buy(L)) : this.say(m.chat.id, L.nick(nick) + '\n\n' + L.fix, rows([web(L.b.read, 'signal')]));
    }
    const f = text && text.length < 200 && FAQ.find(x => x[0].test(text));
    const open = !p.trial && !p.paid && !p.wait, buying = p.want && ['nick', 'net', 'wait', 'check'].includes(p.step);
    if (f && f[4] === 'nick' && open && !buying) { p.step = 'trial'; p.stepAt = this.now; p.nudged = 0; }
    await this.put(u.id, p);
    await this.card(u, p, f ? '💬 Спросил, бот ответил сам' : p.step === 'check' && !text ? '🧾 Прислал подтверждение перевода' : '💬 Вопрос, ждёт ответа', text ? '\n\n' + esc(text.slice(0, 3000)) : '', p.step === 'check' ? 'pay' : null);
    if (!text) await this.call('copyMessage', { chat_id: ADMIN, from_chat_id: m.chat.id, message_id: m.message_id });
    if (f) { const k = f[4] === 'nick' ? field(L) : f[4] === 'pay' ? K.term(L, p.trial) : f[4] === 'read' ? rows([web(L.b.read, 'signal')]) : p.trial ? K.buy(L) : rows([cb(L.b.trial, 'trial')]); return this.say(m.chat.id, f[{ ru: 1, en: 2, ar: 3 }[p.l]], k); }
    return this.say(m.chat.id, p.step === 'check' ? L.paidClaim.split('\n\n')[0] : L.human + (open && !buying ? '\n\n' + L.here : ''), p.step === 'check' ? {} : rows(...(open && !buying ? [[cb(L.b.trial, 'trial')]] : []), [web(L.b.app), web(L.b.ind, 'ind')]));
  }

  // Открыли пробный или получили оплату: кнопка под карточкой или ответ словами
  async grant(uid, kind, n) {
    const p = await this.get(uid), l = p.l || 'ru', L = T[l]; p.l = l; let end;
    if (kind === 'trial') { end = this.now + n * DAY; await this.say(Number(uid), L.open(date(end, l), p.nick), rows([web(L.b.read, 'signal')])); Object.assign(p, { trial: end, trialAt: this.now, sq: { ...p.sq, trial: 0 } }); }
    else {
      const fresh = !(p.paid > this.now), d = new Date(Math.max(this.now, p.paid || 0)); d.setUTCMonth(d.getUTCMonth() + n); end = d.getTime();
      await this.say(Number(uid), L.paid(date(end, l)), rows([web(L.b.ind, 'ind')])); Object.assign(p, { paid: end, want: null, net: null, payAt: null }); if (fresh) { p.paidAt = this.now; p.sq = { ...p.sq, paid: 0 }; }
    }
    Object.assign(p, { rem: 0, wait: false, lastN: this.now, step: 'done' }); await this.put(uid, p);
    return (kind === 'trial' ? 'Пробный' : 'Pro') + ' до ' + date(end, 'ru') + '. Человеку написал, в срок напомню.';
  }
  async fromTeam(m) {
    if (/^\/id(@\w+)?$/.test(m.text || '')) return this.say(m.chat.id, 'Номер этой группы: ' + m.chat.id);
    const r = m.reply_to_message; if (!r || !r.from || !r.from.is_bot) return;
    const id = (r.text || '').match(/\nid:(\d+)$/); if (!id) return;
    const note = t => this.say(ADMIN, t, { reply_to_message_id: m.message_id });
    const c = (m.text || '').trim().toLowerCase().match(/^(открыла?|оплатила?)(?:\s+(\d{1,3}))?[.!]?$/);
    try {
      if (c) { const tr = c[1].startsWith('откр'); return note('Записал: ' + await this.grant(id[1], tr ? 'trial' : 'paid', Number(c[2] || (tr ? 7 : 1)))); }
      if (WALLET.test((m.text || '') + ' ' + (m.caption || ''))) return note('Не отправил: в сообщении адрес кошелька. Напиши человеку лично с ' + SUPPORT + ': нажми на его имя в карточке.');
      await this.call('copyMessage', { chat_id: Number(id[1]), from_chat_id: m.chat.id, message_id: m.message_id });
      return note('Отправлено ✓');
    } catch (e) { if (e.code !== 403 && e.code !== 400) throw e; return note('Не отправилось: человек, скорее всего, заблокировал бота.'); }
  }
  async onButton(q) {
    const d = q.data || '', chat = q.message && q.message.chat, a = d.match(/^a:(trial|paid):(\d+):(\d+)$/);
    if (a) {
      if (!chat || String(chat.id) !== ADMIN) return this.call('answerCallbackQuery', { callback_query_id: q.id });
      // сначала убираем кнопки: второе нажатие не должно продлить срок ещё раз
      try { await this.call('editMessageReplyMarkup', { chat_id: chat.id, message_id: q.message.message_id, reply_markup: { inline_keyboard: [] } }); }
      catch (e) { return this.call('answerCallbackQuery', { callback_query_id: q.id, text: 'Уже записано' }); }
      let t; try { t = 'Записал: ' + await this.grant(a[3], a[1], Number(a[2])); } catch (e) { if (e.code !== 403 && e.code !== 400) throw e; t = 'Не отправилось: человек, скорее всего, заблокировал бота.'; }
      await this.call('answerCallbackQuery', { callback_query_id: q.id }).catch(() => {});
      return this.say(ADMIN, t, { reply_to_message_id: q.message.message_id });
    }
    await this.call('answerCallbackQuery', { callback_query_id: q.id }).catch(() => {});
    if (!chat || chat.type !== 'private') return;
    const p = await this.get(q.from.id); p.l = p.lang || lang(q.from); if (!p.lead) p.lead = this.now;
    return this.action(q.from, chat.id, d, p);
  }
  async update(up) {
    if (up.callback_query) return this.onButton(up.callback_query);
    const m = up.message; if (!m) return;
    if (m.chat.type === 'private') return this.fromUser(m);
    if (String(m.chat.id) === ADMIN || /^\/id/.test(m.text || '')) return this.fromTeam(m);
  }

  // ---- по расписанию: напоминания, подсказки и мягкие касания, если человек остановился на полпути ----
  track(p) {
    if (p.paid) return p.paid > this.now && p.paidAt ? ['paid', p.paidAt] : null;
    // идёт пробный: сначала установка и подсказки, про оплату только если спросил её уже после старта
    if (p.trialAt && p.trial > this.now && (!(p.sq || {}).trial || !(p.payAt > p.trialAt))) return ['trial', p.trialAt];
    if (p.payAt && ((p.sq || {}).pay || 0) < SEQ.pay.length) return ['pay', p.payAt];
    if (p.trial) return p.trialAt ? ['trial', p.trialAt] : null;
    return p.lead && !p.nick && !p.payAt ? ['lead', p.lead] : null;
  }
  async tick() {
    const h = new Date(this.now).getUTCHours(), day = h >= 7 && h < 18; let sent = 0;
    const all = (await this.env.DB.prepare('SELECT id, v FROM people').all()).results;
    for (const r of all) {
      if (sent >= 15) break; // остальные уйдут в следующий запуск
      const p = JSON.parse(r.v), L = T[p.l] || T.ru, uid = Number(r.id), was = r.v, now = this.now;
      try {
        const pro = (p.paid || 0) > 0, end = pro ? p.paid : p.trial, st = !end ? 0 : now >= end ? 2 : now >= end - (pro ? 3 : 2) * DAY ? 1 : 0;
        if (p.wait && now - p.nickAt > 6 * HOUR) { p.wait = false; await this.card({ id: uid, first_name: p.nick, language_code: p.l }, p, '🟠 Ждёт доступа больше 6 часов', '', 'trial'); sent++; }
        if (st > (p.rem || 0)) {
          p.rem = st; p.lastN = now;
          if (st === 2) { await this.say(ADMIN, '🔴 ' + (pro ? 'Pro закончился' : 'Пробный закончился') + '\nНик TradingView: ' + (p.nick || 'не указан') + '\nЗакрой доступ в TradingView, если человек не продлил.\nid:' + uid); sent++; }
          if (!p.mute) { sent++; await this.say(uid, st === 1 ? (pro ? L.soonP : L.soonT)(date(end, p.l || 'ru')) : pro ? L.endP : L.endT, K.buy(L)); }
        } else if (!p.mute && day) {
          // остановился на полпути: через 3 часа напоминаем, на чём остановились, один раз на шаг
          const stuck = { trial: 1, pick: 1, nick: 1, net: 1, wait: 1 }[p.step];
          if (stuck && !p.nudged && now - p.stepAt > 3 * HOUR && now - p.stepAt < 2 * DAY) {
            p.nudged = 1; p.lastN = now; sent++;
            await this.say(uid, L.nudge[p.step], p.step === 'pick' ? K.term(L, p.trial) : p.step === 'net' ? K.net(L) : p.step === 'wait' ? K.sent(L) : {});
          } else if (now - (p.lastN || 0) >= 20 * HOUR && !(p.step === 'check' && now - p.stepAt < 2 * DAY)) {
            const t = this.track(p);
            if (t) {
              const q = SEQ[t[0]], days = t[0] !== 'trial' ? (now - t[1]) / DAY : now < p.trial ? Math.min(7, (now - t[1]) / DAY) : 7 + (now - p.trial) / DAY;
              let i = (p.sq || {})[t[0]] || 0; while (i < q.length - 1 && days >= q[i + 1][0]) i++;
              if (i < q.length && days >= q[i][0]) {
                const [, ru, en, btn, where] = q[i], A = p.l === 'ar' && SEQ_AR[t[0]][i], e = p.l === 'en' ? 1 : 0, name = btn && (A ? A[1] : btn[e]), b = btn && (where.startsWith('bot:') ? cb(name, where.slice(4)) : web(name, where));
                p.sq = { ...p.sq, [t[0]]: i + 1 }; p.lastN = now; sent++;
                await this.say(uid, (A ? A[0] : e ? en : ru) + (t[0] === 'paid' ? '' : A ? '\n\nلإيقاف الرسائل: /stop' : e ? '\n\nStop messages: /stop' : '\n\nНе присылать: /stop'), t[0] === 'trial' && i === 0 ? rows([cb(L.ins[0], 'inst:yes'), cb(L.ins[1], 'inst:no')])
                  : t[0] === 'trial' && i === 3 ? rows(...Object.keys(L.mid).map(x => [cb(L.mid[x], 'mid:' + x)]))
                  : t[0] === 'trial' && i === 4 ? rows([cb(L.why.price, 'why:price'), cb(L.why.unclear, 'why:unclear')], [cb(L.why.few, 'why:few'), cb(L.why.other, 'why:other')], [cb(L.b.buy, 'pay')]) : b ? rows([b]) : {});
              }
            }
          }
        }
      } catch (e) { if (e.code === 403) p.mute = true; else console.log('напоминание не ушло: ' + e.message); }
      const v = JSON.stringify(p); if (v !== was) await this.put(uid, p);
    }
    return sent;
  }
}

// Подпись входящих: производная от ключа бота, сам ключ никуда не передаётся
async function sign(token, what) { const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('marshall-' + what + ':' + token)); return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join(''); }
const ready = env => env.DB.prepare('CREATE TABLE IF NOT EXISTS people (id TEXT PRIMARY KEY, v TEXT NOT NULL)').run();

// Данные приложения подписаны Telegram: чужой язык поменять нельзя
async function appUser(data, token, now) {
  const q = new URLSearchParams(data), hash = q.get('hash') || ''; q.delete('hash');
  const mac = async (key, text) => new Uint8Array(await crypto.subtle.sign('HMAC', await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']), new TextEncoder().encode(text)));
  const key = await mac(new TextEncoder().encode('WebAppData'), token);
  const sig = [...await mac(key, [...q].map(x => x[0] + '=' + x[1]).sort().join('\n'))].map(x => x.toString(16).padStart(2, '0')).join('');
  return sig === hash && now - Number(q.get('auth_date')) * 1000 < DAY ? JSON.parse(q.get('user') || 'null') : null;
}

export default {
  async fetch(req, env, ctx) {
    const path = new URL(req.url).pathname;
    if (path === '/lang' || path === '/act') {
      const headers = { 'Access-Control-Allow-Origin': new URL(APP).origin, 'Access-Control-Allow-Methods': 'POST' };
      if (req.method !== 'POST') return new Response(null, { status: 204, headers });
      const text = await req.text(); let b = {}, u = null;
      try { b = text.length < 5000 ? JSON.parse(text) : {}; u = await appUser(String(b.d || ''), env.TELEGRAM_BOT_TOKEN, Date.now()); } catch (e) { u = null; }
      if (!u || !u.id || !/^(ru|en|ar)$/.test(b.l)) return new Response('no', { status: 403, headers });
      const bot = new Bot(env), p = await bot.get(u.id); p.lang = p.l = b.l;
      if (path === '/act') { // кнопка приложения: бот сам пишет человеку, «Старт» нажимать не надо
        if (!/^(trial|pay|pay_month|pay_year|question|nick|ask)$/.test(b.a) || (b.a === 'ask' && !(typeof b.n === 'string' && b.n.trim().length > 1 && b.n.length < 1001)) || (b.a === 'nick' && !/^[A-Za-z0-9_.-]{3,40}$/.test(b.n))) return new Response('no', { status: 400, headers });
        if (p.actAt && bot.now - p.actAt < 3000) return new Response('ok', { headers });
        p.actAt = bot.now; if (!p.lead) p.lead = bot.now;
        try {
          if (b.a === 'nick') {
            if (!(p.want && ['nick', 'net', 'wait'].includes(p.step))) { p.step = 'trial'; p.stepAt = bot.now; }
            await bot.put(u.id, p); await bot.fromUser({ from: u, chat: { id: u.id }, text: b.n });
            return new Response(p.trial ? 'had' : 'ok', { headers });
          }
          if (b.a === 'ask') { await bot.put(u.id, p); await bot.fromUser({ from: u, chat: { id: u.id }, text: b.n.trim().replace(/^\/+/, '') }); return new Response('ok', { headers }); }
          await bot.action(u, u.id, b.a, p);
        } catch (e) { if (e.code === 403 || e.code === 400) return new Response('start', { status: 409, headers }); throw e; }
        return new Response('ok', { headers });
      }
      await bot.put(u.id, p);
      return new Response('ok', { headers });
    }
    if (req.method !== 'POST') return new Response(env.DB && env.TELEGRAM_BOT_TOKEN ? 'Marshall bot: ready' : 'Marshall bot: not configured');
    if (!env.DB || !env.TELEGRAM_BOT_TOKEN) return new Response('not configured', { status: 503 });
    if (path === '/hook') {
      if (req.headers.get('X-Telegram-Bot-Api-Secret-Token') !== await sign(env.TELEGRAM_BOT_TOKEN, 'hook')) return new Response('no', { status: 403 });
      const up = await req.json();
      try { await new Bot(env).update(up); } catch (e) { console.log('ошибка: ' + e.message); if (!e.code || e.code >= 500) return new Response('retry', { status: 500 }); }
      return new Response('ok');
    }
    if (path === '/import') { // разовый перенос людей из прежнего бота
      if (req.headers.get('X-Import') !== await sign(env.TELEGRAM_BOT_TOKEN, 'import')) return new Response('no', { status: 403 });
      await ready(env); const b = new Bot(env), all = await req.json(); let n = 0;
      for (const [id, p] of Object.entries(all)) { if (!/^\d+$/.test(id) || Object.keys(await b.get(id)).length) continue; p.rem = p.step || 0; p.step = 'done'; p.want = null; delete p.asked; await b.put(id, p); n++; }
      return new Response(JSON.stringify({ ok: true, moved: n }));
    }
    return new Response('not found', { status: 404 });
  },
  async scheduled(ev, env, ctx) { await new Bot(env).tick(); }
};
export { SEQ_AR, Bot, findNick, FAQ, SEQ, T, sign };
