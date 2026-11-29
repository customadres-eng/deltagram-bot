import test from "node:test";
import assert from "node:assert/strict";
import { Bot } from "grammy";
import { decorateMarkup, decorateText, customIdFor, installPremiumEmoji } from "../src/premium.js";

const EMOJI_TAG = /<tg-emoji emoji-id="(\d+)">(.+?)<\/tg-emoji>/u;

test("known emoji become custom emoji tags and keep their fallback", () => {
  const text = decorateText("Привет 👋", { prefix: false });
  const match = text.match(EMOJI_TAG);
  assert.ok(match, text);
  assert.equal(match[1], customIdFor("👋"));
  assert.equal(match[2], "👋");
});

test("pack aliases cover emoji the pack does not contain", () => {
  const text = decorateText("Готово ✅", { prefix: false });
  const match = text.match(EMOJI_TAG);
  assert.ok(match, text);
  assert.equal(match[1], customIdFor("✔️"));
  assert.equal(match[2], "✅");
});

test("code blocks, links and existing custom emoji are left untouched", () => {
  const existing = '<tg-emoji emoji-id="1">✨</tg-emoji>';
  const text = decorateText(`${existing} <code>✅ 123</code> <a href="https://x.test/🔥">🔥</a>`, { prefix: false });
  assert.equal(text, `${existing} <code>✅ 123</code> <a href="https://x.test/🔥">🔥</a>`);
});

test("text without emoji gets a sparkle so no message is plain", () => {
  const text = decorateText("Просто текст");
  assert.match(text, /^<tg-emoji emoji-id="\d+">✨<\/tg-emoji> Просто текст$/u);
});

test("every inline button gets an icon and loses its text emoji", () => {
  const markup = decorateMarkup({
    inline_keyboard: [[
      { text: "🛍 Магазин", callback_data: "menu:shop" },
      { text: "Назад", callback_data: "menu:home" },
      { text: "🇷🇺 Россия", callback_data: "numbers:new:RU" },
    ]],
  });
  const [shop, back, country] = markup.inline_keyboard[0];
  assert.equal(shop.text, "Магазин");
  assert.equal(shop.icon_custom_emoji_id, customIdFor("🛍"));
  assert.equal(back.text, "Назад");
  assert.equal(back.icon_custom_emoji_id, customIdFor("➡️"));
  assert.equal(country.text, "🇷🇺 Россия");
  assert.ok(country.icon_custom_emoji_id);
});

test("the API transformer decorates text, captions and markup", async () => {
  const bot = new Bot("123:TEST");
  const seen = [];
  bot.api.config.use(async (_previous, method, payload) => {
    seen.push({ method, payload });
    return { ok: true, result: { message_id: 1 } };
  });
  installPremiumEmoji(bot);
  await bot.api.sendMessage(1, "Привет 👋", {
    parse_mode: "HTML",
    reply_markup: { inline_keyboard: [[{ text: "Скачать", callback_data: "menu:download" }]] },
  });
  await bot.api.copyMessage(1, 2, 3, { caption: "Файл 📎", parse_mode: "HTML" });

  const [message, copy] = seen;
  assert.equal(message.method, "sendMessage");
  assert.match(message.payload.text, EMOJI_TAG);
  assert.equal(message.payload.reply_markup.inline_keyboard[0][0].icon_custom_emoji_id, customIdFor("⬇️"));
  assert.equal(copy.method, "copyMessage");
  assert.match(copy.payload.caption, EMOJI_TAG);
});

test("the API transformer retries with plain emoji when Telegram rejects custom emoji", async () => {
  const bot = new Bot("123:TEST");
  const attempts = [];
  bot.api.config.use(async (_previous, method, payload) => {
    attempts.push(payload);
    if (attempts.length === 1) throw new Error("Bad Request: CUSTOM_EMOJI_INVALID");
    return { ok: true, result: { message_id: 1 } };
  });
  installPremiumEmoji(bot);
  await bot.api.sendMessage(1, "Привет 👋", { parse_mode: "HTML" });
  assert.equal(attempts.length, 2);
  assert.match(attempts[0].text, EMOJI_TAG);
  assert.equal(attempts[1].text, "Привет 👋");
});
