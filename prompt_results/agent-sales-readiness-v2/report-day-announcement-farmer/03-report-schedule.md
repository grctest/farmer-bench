# 03 · Report schedule — exactly four fixed report days with bounded bands

**Verdict: PASS** `[source-verified]`

`MARKET_REPORTS` (`src/farmbench/engine/market-rhythm.ts:17-32`, `as const`):

| id | day | crops | band |
|----|-----|-------|------|
| `planting_intentions` | 90 | corn, soybean | 90 bps |
| `crop_progress` | 190 | corn, soybean | 120 bps |
| `livestock_on_feed` | 210 | cattle, hog | 140 bps |
| `supply_demand` | 250 | corn, soybean, wheat | 180 bps |

- Exactly four entries; days are fixed day-of-year constants (no seed draw), so
  the calendar is knowable in advance — `manage_markets action=calendar`
  publishes it verbatim and `marketRhythmAlerts` warns ≤7 days ahead
  (`market-rhythm.ts:179-191`).
- Bands are the published volatility per report (0.9%–1.8%); lat matches:
  day 90/90, 190/120, 250/180, 210/140 (`lat.md/events-markets.md:55`).
- Crop keys use market ids (`soybean`, `wheat`); application maps through
  `marketCrop` (`market-rhythm.ts:99-109`), and `cattle`/`hog` quote keys exist
  in `DEFAULT_PRICE_PROFILES` (`engine/markets.ts:336-345`) — see F-04 on whether
  anything settles against them.
- Once-per-year guard: `appliedReports` entries `${id}@${yearIndex}`
  (`market-rhythm.ts:90-94,115-119`); invariant caps history at 24 unique ids
  (`engine/state/invariants-extra.ts:1112-1121`).

Ordering note: the array lists `livestock_on_feed` (210) last although it falls
before `supply_demand` (250); application filters by `report.day === clock.day`,
so order has no behavioural effect. Cosmetic only.
