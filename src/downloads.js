import { emojiTag } from "./emoji.js";
import { translate } from "./i18n.js";

/** Address shown in the desktop client connection instructions. */
export const DOWNLOAD_SERVER = "150.241.69.39:2398";

/** Public RSA key of the download server (not a secret). */
export const DOWNLOAD_RSA_KEY = `-----BEGIN RSA PUBLIC KEY-----
MIIBCgKCAQEAxF//0M0+/5PzgdNagTX+J+dJgr75ZCTuiG8i4x7YwmJF+jiOGCjm
7X7BLCaMc1+hOZYDL3+Gvle/AKykW1qouaCJMVx/H+2l8LFXLelZ2PLawTb8A7Bl
TqWzL3db5BugMNWziL9TuhR8In1bwKY07QVpR9in5zjAsAGLBk+mGt0DnVyMf1Xo
p2lLCFNmm0F4ykcAeaLCCIPbGWddliLY8xEEhI4GO2l1U3kZMwIOdOnAGJFtgUAo
Te+FHR6F1s9adCVZB1teL/hf9R+WmekJwygVz0MYEH7y6U49T45+/W7OF6X6g0W0
j1uSSrsY4qN7twxbTad9zdGZ7ys+9v+PuQIDAQAB
-----END RSA PUBLIC KEY-----`;

function escapeHTML(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/**
 * Caption for the delivered installer. Android gets a short hint, desktop
 * platforms get the server connection instructions with the public key.
 */
export function downloadCaption({ language, product, platform }) {
  const name = escapeHTML(product);
  if (platform === "android") {
    return [
      `${emojiTag("attach")} <b>${name} — Android</b>`,
      "",
      `${emojiTag("check")} ${translate(language, "downloadAndroidHint")}`,
    ].join("\n");
  }
  const label = platform === "windows" ? "Windows" : "MacBook";
  const icon = platform === "windows" ? "desktop" : "sparkle";
  return [
    `${emojiTag(icon)} <b>${name} — ${label}</b>`,
    "",
    `${emojiTag("pin")} ${translate(language, "downloadStepDownload")}`,
    `${emojiTag("arrow")} ${translate(language, "downloadStepAddServer")}`,
    `${emojiTag("globe")} ${translate(language, "downloadStepIp", { ip: DOWNLOAD_SERVER })}`,
    `${emojiTag("lock")} ${translate(language, "downloadStepKey")}`,
    `<pre>${escapeHTML(DOWNLOAD_RSA_KEY)}</pre>`,
  ].join("\n");
}
