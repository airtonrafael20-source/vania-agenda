# Como colocar no ar (GitHub + Vercel, sem Supabase)

1. Crie um repositório no GitHub e envie estas pastas/arquivos: `index.html` e `api/data.js`.
2. Na Vercel: **Add New → Project** → importe o repositório → **Deploy**.
3. No projeto da Vercel: **Storage → Create Database → Upstash Redis** (plano gratuito) → conectar ao projeto. As variáveis do banco são criadas sozinhas.
4. **Settings → Environment Variables**: crie `APP_PASSWORD` com a senha que você e sua assistente vão usar.
5. **Deployments → Redeploy**. Abra o endereço do projeto e entre com a senha.

Dica: use o mesmo link no celular da sua assistente (menu do navegador → "Adicionar à tela inicial").

Para mudar cores/letras: edite o bloco `:root{...}` no começo do `index.html`.
