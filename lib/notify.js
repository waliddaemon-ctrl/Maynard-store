// إشعار تيليغرام اختياري عند كل طلب جديد (يعمل فقط إن ضبطت المتغيرين في البيئة)
export async function notifyTelegram(text) {
  const token = process.env.TELEGRAM_BOT_TOKEN, chat = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chat) return;
  try {
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chat, text: String(text).slice(0, 3500) }),
      signal: AbortSignal.timeout(3000)
    });
  } catch { /* لا نُفشل الطلب بسبب الإشعار */ }
}
