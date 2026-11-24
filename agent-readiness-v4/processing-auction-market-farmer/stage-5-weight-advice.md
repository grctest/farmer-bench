# Stage 5 — Weight advice (v4)

**Intended behavior (lat.md).** Market reports should advise on live-animal weight class so the agent can time a sale (`lat.md/events-markets.md#Market report rhythm`).

**Works now.** The rhythm includes a `livestock_on_feed` report day 210 for `cattle`/`hog` (`src/farmbench/engine/market-rhythm.ts:26`) and a live cash bid (`cashBidCents`, `:132-147`; seed-1 probe `bidCents: 147342`). `COHORT_MARKET_WEIGHT_KG` publishes targets for more species (`src/farmbench/engine/livestock-health.ts:162-166`).

**Broken / missing (PA-4).** `weightClassAdvice` only accepts `cattle|hog` (`market-rhythm.ts:150-162`; `WEIGHT_CLASSES` at `:30-33`), and the tool rejects layer/broiler/sheep (`src/farmbench/tools/registry/market-rhythm.ts:64-75`). The middle band returns `cls:'target', advice:'sell'` regardless of `targetKg`, so a 470 kg animal aimed at 620 kg is mislabeled "sell". Seed-1 probe confirmed `VALIDATION_ERROR {species:'layer'}`.

**Exact fix.** Extend the species union and class table (reusing `COHORT_MARKET_WEIGHT_KG`), and make `cls`/`advice` depend on `targetKg` with a `wait`/`daysToMarket` result below target.
