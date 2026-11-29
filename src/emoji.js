// Custom emoji from the Telegram pack "News Emoji"
// (id 1269403972611866648, short name NewsEmoji, 100 animations).
//
// Message text renders them with <tg-emoji emoji-id="…">fallback</tg-emoji>;
// inline buttons use `icon_custom_emoji_id`. The global layer in premium.js
// decorates every outgoing message and keyboard automatically, and keeps a
// plain-emoji fallback for clients where custom emoji are unavailable.
export const CUSTOM_EMOJI = Object.freeze({
  sparkle: { id: "5325547803936572038", fallback: "✨" },
  shop: { id: "5229064374403998351", fallback: "🛍" },
  profile: { id: "5391112412445288650", fallback: "🥸" },
  lock: { id: "5296369303661067030", fallback: "🔒" },
  daily: { id: "5413879192267805083", fallback: "🗓" },
  download: { id: "5406745015365943482", fallback: "⬇️" },
  info: { id: "5334544901428229844", fallback: "ℹ️" },
  attach: { id: "5305265301917549162", fallback: "📎" },
  desktop: { id: "5282843764451195532", fallback: "🖥" },
  globe: { id: "5447410659077661506", fallback: "🌐" },
  pin: { id: "5397782960512444700", fallback: "📌" },
  check: { id: "5206607081334906820", fallback: "✔️" },
  arrow: { id: "5416117059207572332", fallback: "➡️" },
  shield: { id: "5251203410396458957", fallback: "🛡" },
  warning: { id: "5447644880824181073", fallback: "⚠️" },
  cross: { id: "5210952531676504517", fallback: "❌" },
  chat: { id: "5443038326535759644", fallback: "💬" },
  gear: { id: "5341715473882955310", fallback: "⚙️" },
  money: { id: "5409048419211682843", fallback: "💵" },
  moneyOut: { id: "5231005931550030290", fallback: "💸" },
  trash: { id: "5445267414562389170", fallback: "🗑" },
  refresh: { id: "5375338737028841420", fallback: "🔄" },
  star: { id: "5438496463044752972", fallback: "⭐️" },
  eye: { id: "5210956306952758910", fallback: "👀" },
  clock: { id: "5386367538735104399", fallback: "⌛" },
  crown: { id: "5217822164362739968", fallback: "👑" },
  home: { id: "5416041192905265756", fallback: "🏠" },
  search: { id: "5231012545799666522", fallback: "🔍" },
  mail: { id: "5253742260054409879", fallback: "✉️" },
  gift: { id: "5406683434124859552", fallback: "🛍" },
  pause: { id: "5359543311897998264", fallback: "⏸" },
  play: { id: "5348125953090403204", fallback: "▶️" },
  fire: { id: "5424972470023104089", fallback: "🔥" },
  edit: { id: "5395444784611480792", fallback: "✏️" },
  bell: { id: "5458603043203327669", fallback: "🔔" },
});

export function emojiId(name) {
  return CUSTOM_EMOJI[name]?.id;
}

export function emojiFallback(name) {
  return CUSTOM_EMOJI[name]?.fallback ?? "";
}

/** HTML fragment for message text, e.g. <tg-emoji emoji-id="…">🛍</tg-emoji> */
export function emojiTag(name) {
  const item = CUSTOM_EMOJI[name];
  return item ? `<tg-emoji emoji-id="${item.id}">${item.fallback}</tg-emoji>` : "";
}

/** Remove <tg-emoji> wrappers, keeping the plain emoji fallback. */
export function stripCustomEmoji(text) {
  return String(text ?? "").replace(/<tg-emoji\b[^>]*>(.*?)<\/tg-emoji>/gs, "$1");
}

/** Deep copy of reply_markup without custom-emoji button fields. */
export function stripMarkupEmoji(markup) {
  if (!markup || typeof markup !== "object") return markup;
  if (Array.isArray(markup)) return markup.map((item) => stripMarkupEmoji(item));
  const copy = {};
  for (const [key, value] of Object.entries(markup)) {
    if (key === "custom_emoji_id" || key === "icon_custom_emoji_id") continue;
    copy[key] = stripMarkupEmoji(value);
  }
  return copy;
}
