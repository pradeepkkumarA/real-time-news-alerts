import webpush from 'web-push';
import { env } from '../config/env.js';

// Push is optional: invalid VAPID settings disable it with a warning instead of crashing the server.
function initPush() {
  if (!env.vapid.publicKey || !env.vapid.privateKey) return false;
  try {
    webpush.setVapidDetails(env.vapid.subject, env.vapid.publicKey, env.vapid.privateKey);
    return true;
  } catch (err) {
    console.warn(`[push] disabled, invalid VAPID settings: ${err.message}`);
    return false;
  }
}

export const pushEnabled = initPush();

/** Returns 'ok', 'gone' (subscription expired) or 'error'. */
export async function sendPush(subscription, payload) {
  if (!pushEnabled || !subscription) return 'error';
  try {
    await webpush.sendNotification(subscription, JSON.stringify(payload));
    return 'ok';
  } catch (err) {
    if (err.statusCode === 404 || err.statusCode === 410) return 'gone';
    console.warn('[push] failed:', err.statusCode || err.message);
    return 'error';
  }
}
