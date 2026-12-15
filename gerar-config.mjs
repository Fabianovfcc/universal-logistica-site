// Gera site/config.js com a URL e a chave PÚBLICA (anon/publishable) do Supabase universal-growth.
// A chave pública é feita para ficar no navegador: o visitante só consegue chamar cadastro_site.
// Uso (na pasta "Equipe ia"): node --env-file=.env ../site/gerar-config.mjs
import { writeFileSync } from 'node:fs'
const url = process.env.SUPABASE_URL, chave = process.env.SUPABASE_ANON_KEY
if (!url || !chave) { console.error('Faltam SUPABASE_URL ou SUPABASE_ANON_KEY no .env'); process.exit(1) }
if (/secret|service_role/i.test(chave)) { console.error('Essa não é a chave pública. Abortado.'); process.exit(1) }
writeFileSync(new URL('./config.js', import.meta.url),
  `window.UNIVERSAL_SITE = ${JSON.stringify({ supabaseUrl: url, anonKey: chave })}\n`)
console.log('config.js gerado (chave pública, ' + chave.length + ' caracteres)')
