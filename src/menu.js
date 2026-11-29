import { emojiId, emojiTag } from "./emoji.js";
import { translate } from "./i18n.js";

/**
 * Telegram renders a custom emoji on an inline button through the
 * `icon_custom_emoji_id` field. It is allowed for bots that own a Fragment
 * username or when the bot owner has Telegram Premium, so keyboards try the
 * custom emoji and fall back to a plain prefix only if the API rejects it.
 */
function menuButton(language, emoji, key, callbackData, style = "") {
  const id = emojiId(emoji);
  return {
    text: translate(language, key),
    callback_data: callbackData,
    ...(id ? { icon_custom_emoji_id: id } : {}),
    ...(style ? { style } : {}),
  };
}

/**
 * Main menu text, matching the DeltaGram store bot layout:
 *
 *   🛍 Магазин — покупка звёзд, NFT юзернеймов, номеров и верификаций
 *   🔒 Мои номера — список ваших номеров, привязанных к аккаунту
 *   🥸 Профиль — ваш профиль
 */
export function mainMenuText(language) {
  const line = (emoji, key) => `${emojiTag(emoji)} ${translate(language, key)}`;
  return [
    line("shop", "menuShopLine"),
    line("lock", "menuNumbersLine"),
    line("profile", "menuProfileLine"),
  ].join("\n");
}

/**
 * Main menu keyboard:
 *
 *   [        Магазин        ]
 *   [ Профиль ][ Мои номера ]
 *   [   Ежедневная награда  ]
 *   [ Скачать ][  О боте    ]
 */
export function mainMenuKeyboard(language, { admin = false } = {}) {
  const rows = [
    [menuButton(language, "shop", "buttonShop", "menu:shop", "success")],
    [
      menuButton(language, "profile", "buttonProfile", "menu:profile", "primary"),
      menuButton(language, "lock", "buttonNumbers", "menu:numbers", "primary"),
    ],
    [menuButton(language, "daily", "buttonDaily", "menu:daily", "success")],
    [
      menuButton(language, "download", "buttonDownload", "menu:download", "primary"),
      menuButton(language, "info", "buttonAbout", "menu:about", "primary"),
    ],
  ];
  if (admin) rows.push([menuButton(language, "shield", "buttonAdmin", "admin:menu", "danger")]);
  return { inline_keyboard: rows };
}

/** Platform picker shown after the "Download" button. */
export function downloadMenuText(language, product = "") {
  return [
    `${emojiTag("download")} <b>${translate(language, "downloadPickTitle", { product })}</b>`,
    "",
    `${emojiTag("info")} ${translate(language, "downloadChoose")}`,
  ].join("\n");
}

export function downloadKeyboard(language) {
  const row = (emoji, key, callbackData) => [menuButton(language, emoji, key, callbackData)];
  return {
    inline_keyboard: [
      row("attach", "downloadAndroid", "download:android"),
      row("desktop", "downloadWindows", "download:windows"),
      row("sparkle", "downloadMac", "download:mac"),
      [{ text: translate(language, "back"), callback_data: "menu:home" }],
    ],
  };
}
