// Camada de rede (Supabase REST). Só funções (rpc); as tabelas ficam fechadas no banco.
export const CFG = { url: 'https://sgwiysfbxjeqixdhdkuy.supabase.co', key: 'sb_publishable_117KVMcNgSZhR2CL_vbfPg_u2A7dCse' };
export async function rpc(fn, args = {}) {
  const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 15000);
  try {
    const r = await fetch(`${CFG.url}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: CFG.key, 'Content-Type': 'application/json' }, body: JSON.stringify(args), signal: ctl.signal });
    if (!r.ok) throw new Error('rede ' + r.status);
    const t = await r.text(); return t ? JSON.parse(t) : null;
  } finally { clearTimeout(to); }
}
