# Stage 3 — Report schedule

**Question:** does `MARKET_REPORTS` define exactly four fixed report days with
bounded bands?

## What the source shows

`src/farmbench/engine/market-rhythm.ts#MARKET_REPORTS` is a four-element
`as const` table:

| id | day | crops | bandBps |
|---|---|---|---|
| `planting_intentions` | 90 | corn, soybean | 90 |
| `crop_progress` | 190 | corn, soybean | 120 |
| `supply_demand` | 250 | corn, soybean, wheat | 180 |
| `livestock_on_feed` | 210 | cattle, hog | 140 |

`lat.md/events-markets.md` publishes the same four ids, days and bps. The
`cattle`/`hog` quote keys exist in `DEFAULT_PRICE_PROFILES` specifically so the
day-210 step moves a real quote (the profile comment records that without them
the step was drawn but no price moved).

## Verdict

**Works.** Days, crops and bands are one closed table shared by the tool read,
the Night step and the docs. No gap.

## Evidence

Source-verified: `engine/market-rhythm.ts#MARKET_REPORTS`;
`engine/markets.ts#DEFAULT_PRICE_PROFILES` (cattle/hog rows). Committed-artifact:
`lat.md/events-markets.md` "Market report rhythm".
