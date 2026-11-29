import { PACK_BY_CHAR } from "./emoji-pack.js";
import { emojiTag, stripCustomEmoji, stripMarkupEmoji } from "./emoji.js";

/**
 * Global premium-emoji layer.
 *
 * Every outgoing message and every inline button is decorated automatically,
 * so individual handlers do not have to remember to add <tg-emoji> tags or
 * `icon_custom_emoji_id`. Emoji that the "News Emoji" pack does not contain
 * are mapped to the closest pack emoji through ALIASES; the plain emoji stays
 * as the fallback text for clients where custom emoji are unavailable.
 */

/** Emoji used by the bot but missing from the pack -> closest pack emoji. */
const ALIASES = Object.freeze({
  "✅": "✔️",
  "🎁": "🛍",
  "📱": "📌",
  "📞": "💬",
  "🎡": "🎉",
  "🆔": "🥸",
  "🧹": "🗑",
  "⏳": "⌛",
  "👥": "🥸",
  "🌍": "🌐",
  "↩️": "➡️",
  "🔁": "🔄",
  "🕵️": "👀",
  "🔓": "🔒",
  "🛒": "🛍",
  "👋": "🙂",
  "✍️": "✏️",
  "⌨️": "💬",
  "🔕": "🔔",
  "🎟": "📌",
  "🧾": "💵",
  "📨": "✉️",
  "💰": "💵",
  "🎲": "🎉",
  "🎨": "✨",
  "⏰": "⌛",
  "🕒": "⌛",
  "🔐": "🔒",
  "🔑": "🔒",
  "💼": "📌",
  "▫️": "⏸",
});

// Emoji sequences: a pictograph plus optional variation selector, skin tone,
// keycap or zero-width-joiner continuation. Flags are regional indicators and
// stay plain so country buttons keep their flags.
const EMOJI_RE = /(?:\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic}|[\u{1F3FB}-\u{1F3FF}])*)/gu;

// Regions where emoji must not be touched: existing custom emoji, code/pre
// blocks and link labels (Telegram does not render custom emoji there).
const PROTECTED_RE = /(<tg-emoji\b[^>]*>[\s\S]*?<\/tg-emoji>|<code\b[^>]*>[\s\S]*?<\/code>|<pre\b[^>]*>[\s\S]*?<\/pre>|<a\b[^>]*>[\s\S]*?<\/a>|<[^>]+>)/g;

const ALLOWED_TAGS = new Set(["b", "i", "u", "s", "a", "code", "pre", "blockquote", "span", "tg-emoji", "br"]);
const TAG_RE = /<\/?([a-z-]+)(?:\s[^>]*)?>/gi;

/** Custom emoji id for a plain emoji, or null when the pack cannot show it. */
export function customIdFor(emoji) {
  const variants = [emoji, emoji.replace(/\uFE0F/g, ""), `${emoji}\uFE0F`];
  for (const variant of variants) {
    if (PACK_BY_CHAR[variant]) return PACK_BY_CHAR[variant];
  }
  for (const variant of variants) {
    const alias = ALIASES[variant];
    if (!alias) continue;
    const id = PACK_BY_CHAR[alias] ?? PACK_BY_CHAR[alias.replace(/\uFE0F/g, "")] ?? PACK_BY_CHAR[`${alias}\uFE0F`];
    if (id) return id;
  }
  return null;
}

/**
 * Wrap every known emoji in <tg-emoji>. Text that already contains custom
 * emoji, <code>/<pre> blocks or links is left intact in those regions.
 * When the text has no emoji at all a sparkle is prepended, so no message is
 * sent without a premium emoji.
 */
export function decorateText(text, { prefix = true } = {}) {
  if (typeof text !== "string" || !text) return text;
  const parts = text.split(PROTECTED_RE);
  let changed = false;
  for (let index = 0; index < parts.length; index += 2) {
    const part = parts[index];
    if (!part) continue;
    const replaced = part.replace(EMOJI_RE, (match) => {
      const id = customIdFor(match);
      if (!id) return match;
      changed = true;
      return `<tg-emoji emoji-id="${id}">${match}</tg-emoji>`;
    });
    if (replaced !== part) parts[index] = replaced;
  }
  const result = parts.join("");
  if (changed || !prefix) return result;
  if (/<tg-emoji\b/.test(result)) return result;
  const trimmed = result.trimStart();
  if (!trimmed) return result;
  return `${emojiTag("sparkle")} ${trimmed}`;
}

/** True when every `<` in the text belongs to a tag Telegram accepts. */
function htmlSafe(text) {
  if (!text.includes("<")) return true;
  const leftover = text.replace(TAG_RE, "");
  if (leftover.includes("<")) return false;
  for (const match of text.matchAll(TAG_RE)) {
    if (!ALLOWED_TAGS.has(match[1].toLowerCase())) return false;
  }
  return true;
}

function shouldUseHtml(payload) {
  const mode = payload.parse_mode ? String(payload.parse_mode).toUpperCase() : "";
  if (mode === "HTML") return true;
  if (mode) return false;
  return htmlSafe(String(payload.text ?? payload.caption ?? ""));
}

// ---------------------------------------------------------------------------
// Inline buttons
// ---------------------------------------------------------------------------

// Button icon chosen from callback data when the label has no emoji of its
// own. Ordered: the first matching rule wins.
const DATA_RULES = [
  [/^(menu:home|menu:back)$|^back\b/, "arrow"],
  [/^download:android\b/, "attach"],
  [/^download:windows\b/, "desktop"],
  [/^download:mac\b/, "sparkle"],
  [/^download:/, "download"],
  [/^menu:download$/, "download"],
  [/^menu:shop$|^shop:|^product:|^buy:|^payment:|^stars:custom$/, "money"],
  [/^menu:profile$|^settings:account\b/, "profile"],
  [/^menu:numbers$|^numbers:|^request:number$/, "pin"],
  [/^menu:daily$|^recurring:/, "daily"],
  [/^menu:about$/, "info"],
  [/^menu:support$|^message:contact$|^settings:phone$|^admin:bindphone$|^admin:revoke/, "chat"],
  [/^menu:settings$/, "gear"],
  [/^menu:referrals$|^giveaway:|^admin:grants$|^admin:grant/, "gift"],
  [/^admin:menu$|^admin:access$/, "shield"],
  [/^admin:stats$/, "chart"],
  [/^admin:broadcast$/, "megaphone"],
  [/^admin:stars$|^admin:prices$/, "star"],
  [/^admin:premium$/, "crown"],
  [/^admin:promo$|^admin:invoice$/, "money"],
  [/^admin:refund$|^refund:/, "moneyOut"],
  [/^admin:recurring/, "refresh"],
  [/^admin:verified$|^subscription:check$/, "check"],
  [/^admin:freeze$/, "snowflake"],
  [/^admin:scam$|^admin:fake$|^retention:/, "warning"],
  [/^admin:lookup$|^check:username$/, "search"],
  [/^admin:reply$/, "mail"],
  [/^admin:wheel$/, "sparkle"],
  [/^settings:lang:/, "globe"],
  [/^settings:notifications$/, "bell"],
  [/^phone:unbind$/, "trash"],
  [/^rate:/, "star"],
];

// Fallback when there is no callback data (URL buttons, language pickers...).
const TEXT_RULES = [
  [/^(back|назад)\b/i, "arrow"],
  [/(store|shop|магазин)/i, "shop"],
  [/(profile|профиль)/i, "profile"],
  [/(numbers?|номер)/i, "lock"],
  [/(daily|ежедневн)/i, "daily"],
  [/(download|скачать)/i, "download"],
  [/(about|о боте)/i, "info"],
  [/(support|поддержк)/i, "chat"],
  [/(settings|настройк)/i, "gear"],
  [/(admin|админ)/i, "shield"],
  [/(stars?|звёзд|звезд)/i, "star"],
  [/(gift|подар|бонус)/i, "gift"],
  [/(premium|премиум)/i, "crown"],
  [/(balance|баланс|money|деньг)/i, "money"],
  [/(withdraw|вывод)/i, "moneyOut"],
  [/(cancel|delete|удал|отмен)/i, "trash"],
  [/(confirm|подтверд|готово)/i, "check"],
  [/(refresh|обнов)/i, "refresh"],
  [/(link|ссылк|сайт)/i, "globe"],
  [/(search|поиск|найти)/i, "search"],
  [/(home|главн)/i, "home"],
  [/(close|закрыть)/i, "cross"],
  [/(language|язык)/i, "globe"],
  [/(notif|уведомл)/i, "bell"],
  [/(time|время)/i, "clock"],
];

function iconForButton(text, data) {
  const value = String(text ?? "");
  let id = null;
  for (const match of value.matchAll(EMOJI_RE)) {
    id = customIdFor(match[0]);
    if (id) break;
  }
  if (!id && data) {
    const key = String(data).toLowerCase();
    for (const [pattern, name] of DATA_RULES) {
      if (pattern.test(key)) { id = customIdFor(nameEmoji(name)); break; }
    }
  }
  if (!id) {
    for (const [pattern, name] of TEXT_RULES) {
      if (pattern.test(value)) { id = customIdFor(nameEmoji(name)); break; }
    }
  }
  return id ?? customIdFor("✨");
}

// Map short rule names to a pack emoji.
const NAME_EMOJI = Object.freeze({
  arrow: "➡️",
  attach: "📎",
  desktop: "🖥",
  sparkle: "✨",
  download: "⬇️",
  money: "💵",
  moneyOut: "💸",
  profile: "🥸",
  pin: "📌",
  daily: "🗓",
  info: "ℹ️",
  chat: "💬",
  gear: "⚙️",
  gift: "🛍",
  shield: "🛡",
  chart: "📊",
  megaphone: "📣",
  star: "⭐️",
  crown: "👑",
  refresh: "🔄",
  check: "✔️",
  snowflake: "❄️",
  warning: "⚠️",
  search: "🔍",
  mail: "✉️",
  globe: "🌐",
  bell: "🔔",
  trash: "🗑",
  lock: "🔒",
  home: "🏠",
  cross: "❌",
  clock: "⌛",
});

function nameEmoji(name) {
  return NAME_EMOJI[name] ?? "✨";
}

/** Remove emoji that will be shown as the button icon instead. */
function stripIconEmoji(text) {
  const stripped = String(text ?? "").replace(EMOJI_RE, (match) => (customIdFor(match) ? "" : match));
  const collapsed = stripped.replace(/[ \t]{2,}/g, " ").trim();
  return collapsed || String(text ?? "");
}

function decorateButton(button) {
  if (!button || typeof button !== "object") return button;
  if (button.icon_custom_emoji_id) return button;
  const text = String(button.text ?? "");
  if (!text) return button;
  const id = iconForButton(text, button.callback_data ?? button.url ?? button.web_app?.url);
  if (!id) return button;
  return { ...button, text: stripIconEmoji(text), icon_custom_emoji_id: id };
}

/**
 * Add `icon_custom_emoji_id` to every inline button and strip the leading
 * emoji from its label, so the premium icon is not duplicated as text.
 */
export function decorateMarkup(markup) {
  if (!markup || typeof markup !== "object") return markup;
  if (Array.isArray(markup)) {
    let changed = false;
    const rows = markup.map((row) => {
      if (!Array.isArray(row)) return decorateMarkup(row);
      let rowChanged = false;
      const buttons = row.map((button) => {
        const next = decorateButton(button);
        if (next !== button) rowChanged = true;
        return next;
      });
      if (rowChanged) changed = true;
      return rowChanged ? buttons : row;
    });
    return changed ? rows : markup;
  }
  if (!Array.isArray(markup.inline_keyboard)) return markup;
  const inline_keyboard = decorateMarkup(markup.inline_keyboard);
  return inline_keyboard === markup.inline_keyboard ? markup : { ...markup, inline_keyboard };
}

// ---------------------------------------------------------------------------
// grammY transformer
// ---------------------------------------------------------------------------

const TEXT_METHODS = new Set(["sendMessage", "editMessageText"]);
const CAPTION_METHODS = new Set([
  "sendPhoto", "sendDocument", "sendVideo", "sendAnimation",
  "sendAudio", "sendVoice", "editMessageCaption", "copyMessage",
]);

function decoratePayload(method, payload) {
  if (!payload || typeof payload !== "object") return payload;
  let copy = payload;
  const ensureCopy = () => { if (copy === payload) copy = { ...payload }; };

  if ((TEXT_METHODS.has(method) || CAPTION_METHODS.has(method)) && shouldUseHtml(payload)) {
    const field = TEXT_METHODS.has(method) ? "text" : "caption";
    if (typeof payload[field] === "string") {
      const decorated = decorateText(payload[field]);
      if (decorated !== payload[field]) {
        ensureCopy();
        copy[field] = decorated;
        copy.parse_mode = "HTML";
      }
    }
  }

  if (method === "sendMediaGroup" && Array.isArray(payload.media)) {
    const media = payload.media.map((item) => {
      if (!item || typeof item.caption !== "string") return item;
      if (!shouldUseHtml(item)) return item;
      const decorated = decorateText(item.caption);
      return decorated === item.caption ? item : { ...item, caption: decorated, parse_mode: "HTML" };
    });
    if (media.some((item, index) => item !== payload.media[index])) {
      ensureCopy();
      copy.media = media;
    }
  }

  if (payload.reply_markup) {
    const markup = decorateMarkup(payload.reply_markup);
    if (markup !== payload.reply_markup) {
      ensureCopy();
      copy.reply_markup = markup;
    }
  }

  return copy;
}

function plainPayload(payload) {
  if (!payload || typeof payload !== "object") return payload;
  const copy = { ...payload };
  if (typeof copy.text === "string") copy.text = stripCustomEmoji(copy.text);
  if (typeof copy.caption === "string") copy.caption = stripCustomEmoji(copy.caption);
  if (Array.isArray(copy.media)) copy.media = copy.media.map((item) => (item && typeof item.caption === "string" ? { ...item, caption: stripCustomEmoji(item.caption) } : item));
  if (copy.reply_markup) copy.reply_markup = stripMarkupEmoji(copy.reply_markup);
  return copy;
}

function isCustomEmojiError(error) {
  const text = String(error?.description ?? error?.message ?? error ?? "");
  return /custom emoji/i.test(text) || /CUSTOM_EMOJI/.test(text);
}

/**
 * Install the transformer on a grammY bot. Call it once, right after the bot
 * is created. The fallback path resends the same request with plain emoji if
 * Telegram rejects the custom ones, so old clients and accounts without
 * Premium keep working.
 */
export function installPremiumEmoji(bot) {
  bot.api.config.use(async (previous, method, payload, signal) => {
    const decorated = decoratePayload(method, payload);
    try {
      return await previous(method, decorated, signal);
    } catch (error) {
      if (decorated === payload || !isCustomEmojiError(error)) throw error;
      return previous(method, plainPayload(decorated), signal);
    }
  });
  return bot;
}
