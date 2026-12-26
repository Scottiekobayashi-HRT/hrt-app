/* Backup photo route for Scottie's Tokyo Picks. If a browser can't load a photo straight from
   Wikimedia Commons, it asks here instead. Only small Commons thumbnails are allowed. */
export async function onRequestGet({ request }) {
  const u = new URL(request.url).searchParams.get("u") || "";
  if (!/^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/thumb\/[0-9a-f]\/[0-9a-f]{2}\/[^?#]+\/(330|960)px-[^/?#]+$/.test(u)) return new Response("Not allowed", { status: 400 });
  const r = await fetch(u, { headers: { "user-agent": "HawaiiRewardTravel-TokyoPicks/1.0 (https://hawaiirewardtravel.com)" }, cf: { cacheTtl: 2592000, cacheEverything: true } });
  if (!r.ok || !/^image\//.test(r.headers.get("content-type") || "")) return new Response("Not found", { status: 404 });
  return new Response(r.body, { headers: { "content-type": r.headers.get("content-type"), "cache-control": "public, max-age=2592000", "x-content-type-options": "nosniff" } });
}
