# Pesu

Conversational Tamil, Romanized first (பேசு = speak).

Phrase order: Romanized → English → Tamil script → Sarvam TTS (`ta-IN`).

## Setup

```bash
cp .env.example .env
npm install
npm run db:push
npm run db:seed
npm run dev
```

http://localhost:3000

The seed deletes and rebuilds lesson content, which wipes learner attempts. It refuses to run when `NODE_ENV=production` or `DATABASE_URL` is not a local `file:` database unless `ALLOW_PRODUCTION_SEED=1` is set, and `npm run db:reset` checks the same guard before it wipes the database.

On a local database the seed also creates two accounts:

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@pesu.app | pesu-admin-123 |
| Learner | demo@pesu.app | demo1234 |

New sign-ups are always learners. To make an existing account an admin, run `npm run promote -- you@example.com`.

Streak and daily XP days roll over at midnight UTC.

```
SARVAM_API_KEY=your_key
SARVAM_TTS_MODEL=bulbul:v3
SARVAM_TTS_SPEAKER=kavitha
SARVAM_TTS_LANGUAGE=ta-IN
```

No key: lessons work; generate audio later from Admin. Generated audio is stored in `storage/audio` and served to signed-in users through `/api/audio/file/`, so that folder has to be writable and persistent where you deploy. Password reset has no email sender; in development the UI shows a local reset link. For a real user, run `npm run reset-link -- you@example.com` and send them the printed path on your site's address; the link works for an hour. Expired and used reset tokens are cleaned up automatically.

Before deploying, set `AUTH_SECRET` in `.env` to a long random value (`openssl rand -base64 32`). In production, sign in, sessions and every page that checks them return a 500 with an `AUTH_SECRET is missing or still a placeholder` error until it is set; the server itself still starts.

Rate limits are kept in memory, per server instance, and apply to sign in, guest sign in, sign up and password reset. They are best effort, and how well they work depends on knowing who is calling. Set `TRUST_CLOUDFLARE=1` when the app sits behind Cloudflare, or `TRUSTED_PROXY_HOPS` to the number of proxies in front of it; on Vercel, Render, Fly, Railway, Netlify and Koyeb one proxy hop is assumed when it is unset. With a known address, failed sign-ins are limited per address and email and per address, and a correct password is never refused because of failures from somewhere else. When no address is known, limits fall back to a `pesu_sid` cookie, then to a hash of the browser's user agent, then to one shared bucket for clients that send neither. A script can mint cookies or vary its user agent, so in that mode brute-force protection is weak: repeated failures against one account only slow down further failed attempts (up to 3 seconds each), and never block the correct password. At most 5 sign-in attempts run at once per email. Extra parallel attempts wait their turn for up to 3 seconds, with at most 20 waiting, and only get a "too many attempts" answer if no slot frees up, so the real owner can still sign in while someone else is guessing, a few seconds late. A steady stream of parallel guesses can still fill the queue, which is why knowing the caller's address matters. Guest sign-ins are also capped per hour (`GUEST_HOURLY_CAP`, default 2000), and guests are cleaned up automatically: after a day with no real progress and after 31 days otherwise. Production logs a warning once when no address is available. A single source can hold at most 200 limiter entries, and a full table drops expired entries first, then the least recently used ones that are not locked, and the oldest locked ones only as a last resort.

Practice (`/practice`) drills published words and phrases by meaning, with pick, reverse-pick and type modes. It uses the lessons you have started or finished, or everything when you have fewer than 12 items so far. It does not change XP or the review queue. The Progress page lists weakest words and has a theme picker.

Onboarding sets `tamilLevel` and may skip early Survival lessons for heritage speakers.

## License

MIT
