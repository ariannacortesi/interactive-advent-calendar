/** Read-only smoke checks, apart from Auth login/logout. Never print credentials/tokens. */
import { createClient } from '@supabase/supabase-js';
const vars = ['VITE_SUPABASE_URL','VITE_SUPABASE_ANON_KEY','VERIFY_PLAYER_EMAIL','VERIFY_PLAYER_PASSWORD','VERIFY_ADMIN_EMAIL','VERIFY_ADMIN_PASSWORD'] as const;
for(const key of vars) if(!process.env[key]) throw new Error(`Configura ${key} in .env.verify.local (file ignorato da Git).`);
const create = () => createClient(process.env.VITE_SUPABASE_URL!,process.env.VITE_SUPABASE_ANON_KEY!,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
const player=create(),admin=create(),anonymous=create();
async function check(name:string, ok:boolean) {if(!ok) throw new Error(`Verifica fallita: ${name}`); console.log(`OK: ${name}`);}
try {
  for(const [client,role] of [[player,'PLAYER'],[admin,'ADMIN']] as const) {
    const {error}=await client.auth.signInWithPassword({email:process.env[`VERIFY_${role}_EMAIL`]!,password:process.env[`VERIFY_${role}_PASSWORD`]!});
    await check(`login ${role}`,!error);
    const result=await client.rpc('game_state');await check(`ruolo ${role}`,!result.error&&result.data.role===role.toLowerCase());
  }
  await check('RPC anonima respinta',Boolean((await anonymous.rpc('game_state')).error));
  await check('admin RPC negata al giocatore',Boolean((await player.rpc('admin_dashboard')).error));
  await check('soluzioni non leggibili direttamente',Boolean((await player.from('quiz_solutions').select('*')).error));
  const {data,error}=await admin.rpc('admin_dashboard');await check('25 giorni e 13 quiz',!error&&data.days.length===25&&data.days.filter((d:{kind:string})=>['single','ranking'].includes(d.kind)).length===13);
  console.log('Verifica remota completata. Nessun tentativo o contenuto modificato.');
} finally {await Promise.all([player.auth.signOut(),admin.auth.signOut()]);}
