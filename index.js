// === Life Improv Bot: стили + кнопки ===
require('dotenv').config();
const { Telegraf, Markup } = require('telegraf');

console.log('[ENV] token present:', !!process.env.TELEGRAM_TOKEN);
const bot = new Telegraf(process.env.TELEGRAM_TOKEN);

// --- колоды ---
const decks = {
  mood: ['Гость улиц', 'Архитектор пауз', 'Ночной картограф', 'Собиратель деталей'],
  microquest: [
    'Пересядь в другой угол и сделай 10 минут своего дела',
    'Запиши 3 мысли, которые приходят прямо сейчас',
    'Сверни на незнакомую улицу',
  ],
  conflict: [
    'Хочу порядок ↔ бардак на столе. Точка ноль — взгляд. Действие — убрать только 3 предмета',
    'Хочу прогуляться ↔ дождь. Точка ноль — у двери. Действие — выйти на 3 минуты и вернуться',
  ],
  reward: [
    'Смешная гифка другу',
    'Запиши в заметку «что порадовало»',
    'Кофе или чай с удовольствием',
  ],
};

// --- стили оформления руки ---
const styles = {
  RPG: (pick) => ({
    mood: `🎭 Ты сегодня — «${pick(decks.mood)}».`,
    quest: `🧭 Микроквест: ${pick(decks.microquest)}.`,
    conflict: `⚡ Линза конфликта: ${pick(decks.conflict)}.`,
    reward: `🎁 Награда: ${pick(decks.reward)}.`,
  }),
  Zen: (pick) => ({
    mood: `🎭 Настрой: «${pick(decks.mood)}»`,
    quest: `🧭 Мини-внимание: ${pick(decks.microquest)}.`,
    conflict: `⚡ Заметь паузу: ${pick(decks.conflict)}.`,
    reward: `🎁 Маленькая радость: ${pick(decks.reward)}.`,
  }),
  Explorer: (pick) => ({
    mood: `🎭 Роль: «${pick(decks.mood)}»`,
    quest: `🧭 Разведка: ${pick(decks.microquest)}.`,
    conflict: `⚡ Пересечение интересов: ${pick(decks.conflict)}.`,
    reward: `🎁 Трофей: ${pick(decks.reward)}.`,
  }),
};

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const userStyle = new Map();     // chatId -> 'RPG' | 'Zen' | 'Explorer'
const lastHand = new Map();      // chatId -> текст последней руки

// собрать «руку» под выбранный стиль
function buildHand(style = 'RPG') {
  const t = styles[style] || styles.RPG;
  const m = t(pick);
  return `${m.mood}\n${m.quest}\n${m.conflict}\n${m.reward}`;
}

// клавиатура
const KB = Markup.inlineKeyboard([
  [Markup.button.callback('🎲 Ещё', 'MORE')],
  [Markup.button.callback('🙈 Пропустить', 'SKIP')],
  [Markup.button.callback('💾 Сохранить', 'SAVE')],
]);

async function sendHand(ctx) {
  const style = userStyle.get(ctx.chat.id) || 'RPG';
  const text = buildHand(style);
  lastHand.set(ctx.chat.id, text);
  return ctx.reply(text, KB);
}

// --- команды ---
bot.start((ctx) => {
  userStyle.set(ctx.chat.id, 'RPG'); // стиль по умолчанию
  ctx.reply(
`👋 Привет! Это **Life Improv Game** 🎲

Игра-импровизация для жизни: бот даёт случайные роли, мини-квесты, взгляд на конфликт и маленькие радости.

📌 Команды:
- /play — комбинация 🎭🧭⚡🎁
- /style — выбрать стиль (RPG | Zen | Explorer)
- /surprise — случайный мини-квест
- /conflict — случайный конфликт
- /ping — проверка связи

🎛 Кнопки под картой:
- «🎲 Ещё» — новая комбинация в выбранном стиле
- «🙈 Пропустить» — ничего не делать (игра без обязаловки)
- «💾 Сохранить» — пришлю текущую карту в чат как заметку

Играй легко: можно выполнить всё, часть или просто улыбнуться 🙂`
  );
});


bot.command('ping', (ctx) => ctx.reply('pong'));
bot.command('play', sendHand);
bot.command('surprise', (ctx) => ctx.reply('🎯 ' + pick(decks.microquest)));
bot.command('conflict', (ctx) => ctx.reply('⚡ ' + pick(decks.conflict)));

// /style  или /style <имя>
bot.command('style', (ctx) => {
  const arg = (ctx.message.text.split(' ')[1] || '').trim();
  const allowed = ['RPG', 'Zen', 'Explorer'];

  if (allowed.includes(arg)) {
    userStyle.set(ctx.chat.id, arg);
    return ctx.reply(`Стиль: ${arg}. Жми /play.`);
  }

  // если аргумента нет — показать кнопки выбора
  return ctx.reply('Выбери стиль:', Markup.inlineKeyboard([
    [Markup.button.callback('🎲 RPG', 'STYLE_RPG')],
    [Markup.button.callback('🧘 Zen', 'STYLE_ZEN')],
    [Markup.button.callback('🧭 Explorer', 'STYLE_EXPLORER')],
  ]));
});


// --- кнопки ---
bot.action('MORE', async (ctx) => {
  const style = userStyle.get(ctx.chat.id) || 'RPG';
  const text = buildHand(style);
  lastHand.set(ctx.chat.id, text);
  try {
    await ctx.editMessageText(text, KB);
  } catch {
    await ctx.reply(text, KB);
  }
});

bot.action('SKIP', async (ctx) => {
  await ctx.answerCbQuery('Пропущено. Никаких обязательств 🙂');
});

bot.action('SAVE', async (ctx) => {
  const text = lastHand.get(ctx.chat.id) ||
               ctx.update?.callback_query?.message?.text ||
               'Пока нечего сохранять 🙂';
  await ctx.answerCbQuery('Сохраню в чат ниже');
  await ctx.reply('💾 Сохранено:\n\n' + text);
});
bot.action('STYLE_RPG', async (ctx) => {
  userStyle.set(ctx.chat.id, 'RPG');
  await ctx.answerCbQuery('Стиль: RPG');
  await ctx.editMessageText('Стиль: RPG. Жми /play.');
});

bot.action('STYLE_ZEN', async (ctx) => {
  userStyle.set(ctx.chat.id, 'Zen');
  await ctx.answerCbQuery('Стиль: Zen');
  await ctx.editMessageText('Стиль: Zen. Жми /play.');
});

bot.action('STYLE_EXPLORER', async (ctx) => {
  userStyle.set(ctx.chat.id, 'Explorer');
  await ctx.answerCbQuery('Стиль: Explorer');
  await ctx.editMessageText('Стиль: Explorer. Жми /play.');
});

// --- запуск с диагностикой и очисткой вебхука ---
(async () => {
  try {
    // если раньше включался вебхук где-то — снимаем, чтобы polling работал
    await bot.telegram.deleteWebhook({ drop_pending_updates: true }).catch(() => {});
    const me = await bot.telegram.getMe();
    console.log('[ME]', me.username, me.id);

    await bot.launch(); // long polling
    console.log('[OK] bot launched 🚀');
  } catch (e) {
    console.error('[LAUNCH ERROR]', e.response?.description || e.message || e);
    process.exit(1);
  }
})();

// корректная остановка
process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));