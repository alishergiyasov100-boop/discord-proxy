# discord-proxy

Минимальный stateless прокси к Discord REST API на Vercel Edge Functions.

Любой запрос на `https://<your-deploy>.vercel.app/api/v10/...` прокидывается
один-в-один на `https://discord.com/api/v10/...`. Headers (включая `Authorization`)
передаются без изменений. Используется ботом `medieval-empire-bot`, который
крутится на HF Spaces (где outbound к discord.com интермиттентно банится Cloudflare).

## Deploy

1. Залогинься на vercel.com → Sign in with GitHub
2. Add New → Project → Import этот репо
3. Framework Preset: Other (Vercel сам распознает /api/)
4. Deploy

После деплоя в боте выставь env:
```
DISCORD_API_BASE=https://<your-deploy>.vercel.app/api/v10
```
