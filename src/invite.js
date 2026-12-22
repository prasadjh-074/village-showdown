import { isCode } from './duel.js';

// Only create links that another device can open. In particular, never copy
// a local file:// URL or a transient query string into a room invitation.
export function makeInviteURL(page, code) {
  if (!isCode(code)) return null;
  try {
    const url = new URL(page);
    if (url.protocol !== 'https:' || url.username || url.password) return null;
    url.search = '';
    url.hash = 'team=' + code;
    return url.href;
  } catch {
    return null;
  }
}
