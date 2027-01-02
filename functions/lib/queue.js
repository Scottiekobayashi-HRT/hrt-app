/* The Mac mini asks every 2 minutes if anything is waiting. Looking through the store that often would use up Cloudflare's free daily
   limit on "list" requests (1,000 per day), and then other pages would fail. So whoever adds something raises a flag, and the Mac's
   question only reads the flag. Once an hour it looks anyway, in case a flag was missed. */
const OLD = 10 * 6e4;
export async function raise(env, prefix, now = Date.now()) { try { await env.ASK_SCOTTIE.put("flag:" + prefix, String(now)); } catch (e) { console.log("flag not raised", prefix); } }
export async function waiting(env, prefix, limit, now = Date.now()) {
  const f = Number((await env.ASK_SCOTTIE.get("flag:" + prefix)) || 0);
  if (!f && new Date(now).getUTCMinutes() > 1) return [];
  const keys = (await env.ASK_SCOTTIE.list({ prefix, limit })).keys;
  if (f && !keys.length && now - f > OLD) await env.ASK_SCOTTIE.delete("flag:" + prefix); /* not sooner: something added a moment ago may not show yet */
  return keys;
}
