# FoodAdvisor

Scan a food barcode to see its nutrition, get any worrying additives flagged and explained in plain English, and log what you eat to a daily calorie diary.

<!-- Add 2–3 screenshots here: the scanner, a product page, and a product with flagged additives. -->

## What it does

- **Scans barcodes** (EAN-13, EAN-8, UPC-A/E, Code 128) with the phone camera and looks the product up in the [Open Food Facts](https://world.openfoodfacts.org/) database.
- **Shows nutrition per 100 g**: calories, protein, carbs, sugars, fat, saturated fat, fibre and salt.
- **Ingredient Watchdog**: checks the ingredients against a watchlist of 19 additives and ingredients (synthetic dyes, nitrites, BHA/BHT, artificial sweeteners, trans fats and more). Each one found gets a high, medium or low severity and a plain-English explanation, and the product is rated *Looks clean*, *Some concerns* or *Significant concerns*.
- **Deeper analysis with Claude**: one tap sends the ingredient list to a Supabase Edge Function, which asks the Anthropic Claude API for a short assessment. The API key stays on the server, not in the app.
- **Food diary**: log a scanned product, and the Today screen totals your calories against a daily goal. Entries are stored in Supabase.

## Why I built it

I kept checking squash, energy drinks and protein bars for sweeteners and additives, and no single app did both nutrition tracking and an ingredient check. So I built one.

## Tech

- React Native 0.81 with Expo SDK 54 and Expo Router, in TypeScript
- Zustand for app state
- Supabase: Postgres for the diary, plus a Deno Edge Function for the Claude call
- Anthropic Claude API
- Open Food Facts API

```
src/app/        screens: Today, Scanner, scan result
src/services/   Open Food Facts client, ingredient watchdog, Supabase client
src/store/      Zustand stores for scans and the diary
supabase/       database migration and the analyze-ingredients Edge Function
```

## Running it locally

```bash
npm install
npx expo start
```

Then scan the QR code with the Expo Go app on your phone (the project targets Expo SDK 54).

Scanning and the watchdog work straight away. The diary and deeper analysis need a Supabase project:

1. Copy `.env.example` to `.env` and fill in your Supabase project URL and anon key.
2. Run `supabase/migrations/0001_diary.sql` on your database.
3. Deploy the function and give it an Anthropic key: `supabase functions deploy analyze-ingredients`, then `supabase secrets set ANTHROPIC_API_KEY=...`.

## What's next

- Accounts with Supabase Auth, replacing the current on-device ID, with row-level security tied to each user (the current database policies are open for development)
- Choosing a serving size and meal when logging, instead of a fixed 100 g snack
- Setting your own daily calorie and macro goals in the app

## Author

Odhran Jennings, final-year Computer Science at Ulster University · [odhran132.github.io](https://odhran132.github.io)
