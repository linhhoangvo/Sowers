// Cloudflare migration: the existing Sowers app and D1 workspace.
// Access must run on the Worker hostname. No anonymous access or service-token-only access.
import { html, operations } from "./app-content.js";
const json = (value, status=200) => new Response(JSON.stringify(value), {
  status, headers: {"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}
});
const denied = () => json({error:"Access denied"},403);
const requiredArrays = ["workshops","expenses","bookings","teamTasks","materialCatalog","capitalExpenses"];
function validPayload(p) {
  return p && typeof p === "object" && !Array.isArray(p) &&
    requiredArrays.every(key => Array.isArray(p[key])) &&
    p.checks && typeof p.checks === "object" &&
    (!("payments" in p) || Array.isArray(p.payments));
}
async function getRow(db) {
  const row = await db.prepare("SELECT version,payload FROM sowers_workspace WHERE id='sowers'").first();
  return row ? {version:row.version,payload:JSON.parse(row.payload)} : null;
}
async function authorizedEmail(ctx,env) {
  if (!ctx.access || !env.ALLOWED_EMAILS) return null;
  const identity = await ctx.access.getIdentity();
  const email = String(identity?.email || "").trim().toLowerCase();
  const allowed = String(env.ALLOWED_EMAILS).split(",").map(x=>x.trim().toLowerCase()).filter(Boolean);
  return email && allowed.includes(email) ? email : null;
}
export default {
  async fetch(request,env,ctx) {
    try {
      const email = await authorizedEmail(ctx,env);
      if (!email) return denied();
      const url = new URL(request.url);
      if (request.method === "GET" && url.pathname === "/api/identity") return json({email});
      if (url.pathname === "/api/workspace") {
        if (request.method === "GET") return json(await getRow(env.DB));
        if (!["POST","PATCH"].includes(request.method)) return json({error:"Method not allowed"},405);
        if (request.headers.get("Origin") !== url.origin ||
            !request.headers.get("Content-Type")?.toLowerCase().startsWith("application/json")) return denied();
        const raw = await request.text();
        if (new TextEncoder().encode(raw).length > 1500000) return json({error:"Backup too large"},413);
        let body;
        try { body=JSON.parse(raw); } catch {return json({error:"Invalid JSON"},400);}
        if (!validPayload(body?.payload)) return json({error:"Invalid workspace backup"},400);
        const payload=JSON.stringify(body.payload);
        if (request.method === "POST") {
          const result=await env.DB.prepare("INSERT INTO sowers_workspace(id,version,payload) VALUES ('sowers',1,?) ON CONFLICT(id) DO NOTHING").bind(payload).run();
          return result.meta.changes===1 ? json([{version:1,payload:body.payload}],201) : json({error:"Workspace already initialized"},409);
        }
        const version=Number(url.searchParams.get("version"));
        if (!Number.isSafeInteger(version) || version<1 || version>=Number.MAX_SAFE_INTEGER) return json({error:"Invalid version"},400);
        const result=await env.DB.prepare("UPDATE sowers_workspace SET version=version+1,payload=?,updated_at=CURRENT_TIMESTAMP WHERE id='sowers' AND version=?").bind(payload,version).run();
        return json(result.meta.changes===1 ? [{version:version+1,payload:body.payload}] : []);
      }
      if (request.method !== "GET" && request.method !== "HEAD") return json({error:"Method not allowed"},405);
      const headers={"Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer","X-Frame-Options":"DENY"};
      if (url.pathname === "/" || url.pathname === "/index.html") return new Response(request.method==="HEAD"?null:html,{headers:{...headers,"Content-Type":"text/html; charset=utf-8"}});
      if (url.pathname === "/operations-v2.js") return new Response(request.method==="HEAD"?null:operations,{headers:{...headers,"Content-Type":"application/javascript; charset=utf-8"}});
      return json({error:"Not found"},404);
    } catch(error) {
      console.error("Sowers request failed",error?.name);
      return json({error:"Unable to access workspace"},500);
    }
  }
};
