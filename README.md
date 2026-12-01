# ruby eats 🍙

a little recipe box for what's in my fridge.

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
