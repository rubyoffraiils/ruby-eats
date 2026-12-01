# ruby eats 🍙

ok ruby figure out what to eat

<p align="center">
  <img src="docs/screens.png" alt="ruby eats: search by ingredient, pantry, idea card and new idea screens" width="100%">
</p>

<p align="center"><sub>search by ingredient · my pantry · idea card · new idea</sub></p>

type an ingredient you have and see every idea that uses it, keep a running pantry to see what you can make right now, and save the things you've made (with photos) or want to try.

## stack

- [Next.js](https://nextjs.org) (App Router)
- [Supabase](https://supabase.com) for sign in, the database and photo storage
- Tailwind CSS, Mali font

## run it

1. Run `supabase/schema.sql` in your Supabase project's SQL Editor.
2. Copy your project URL and publishable key into `.env.local`:

   ```
   NEXT_PUBLIC_SUPABASE_URL=...
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=...
   ```

3. `npm install` then `npm run dev`, and open http://localhost:3000.
