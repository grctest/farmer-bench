# Stage 3 — Holiday pulse

**Question:** does `seasonalMarketFactor` place a flower-specific holiday pulse
into the quoted close on the documented days, or does the flower profile carry
no holiday pulse at all?

**Outcome:** `dead/misaligned` — a pulse exists, but it is a 4% pre-harvest
Gaussian parked at run day 45 (14 April), outside every `cut_flowers` cut window
(1 June – 20 September). (`runtime-probed` + `source-verified`.)

## Probe command and seed

```sh
bun run prompt_results/agent-sales-readiness-v2/64-flower-holiday-demand-farmer/repro/probe-64-flower-holiday-audit.ts
```

Fixed seed: `1`; direction check seed `2`. Probe block: `s3-pulse-placement`.
Ledger delta: **0** (pure helper).

## Observed result

Profile read from the live state:

```
cut_flowers: { basePriceCents: 650, preHarvestPeakDay: 45, harvestPeakDay: 250, unit: "bunch" }
```

Calendar mapping (`core/calendar.ts`, crop year is March–February):

| Run day | Calendar date | `seasonalMarketFactor('cut_flowers', day)` |
|---:|---|---:|
| 45 | 14 April | 1.0400 |
| 93 (first cut window starts) | 1 June | 1.0226 |
| 112 | 20 June | 1.0131 |
| 203 (last cut window ends) | 19 September | 0.9574 |
| 250 | 5 November | 0.9001 |
| 351 (Valentine's Day, 14 Feb) | 14 February | 1.0150 |

- The "gift-holiday demand pulse" comment at `markets.ts:449` is on
  `preHarvestPeakDay: 45`. Run day 45 is **14 April**, not a gift holiday and
  48 days before the first flower cut window. Valentine's Day is run day 351
  and only sees the Gaussian tail (1.015).
- `harvestPeakDay: 250` is 5 November — after the last cut window, so the 10%
  harvest discount never lands on a harvestable flower.
- The pulse amplitude is `PRE_HARVEST_PREMIUM = 0.04` (4%), while the daily
  noise stationary band is ≈ 2.8%. In the seed-1 path the five highest closes
  are all outside the cut window (days 28, 4, 6, 5, 78 → 710, 708, 707, 700,
  697). The best inside-window close is 692 at day 121. Seed 2 behaves the same:
  top closes at days 71, 73, 70, 74, 25; best inside window 689 at day 115.

**Conclusion:** the only "holiday pulse" is an advisory seasonal literal that is
misplaced relative to the flower cut lifecycle and therefore cannot be realized
by any flower sale. Nothing in the sale path reads a holiday schedule.

## Source symbols inspected

- `src/farmbench/engine/markets.ts#DEFAULT_PRICE_PROFILES` (cut_flowers row,
  lines 451–458) — comment claims a gift-holiday pulse at day 45.
- `src/farmbench/engine/markets.ts#seasonalMarketFactor`
  (`PRE_HARVEST_PREMIUM = 0.04`, `HARVEST_DISCOUNT = 0.1`, Gaussian widths
  45/36).
- `src/farmbench/engine/markets.ts#stepMarketPrices` (target = base × factor).
- `src/farmbench/core/calendar.ts#runDayFromCalendarDate` /
  `calendarDateFromRunDay`.
- `src/farmbench/catalog/data/crops/cut_flowers.json#cutting.windows` (June–Sep).
- `src/farmbench/engine/market-rhythm.ts#MARKET_REPORTS` — no flower report.

## Fixes

1. Move `cut_flowers.preHarvestPeakDay` into a harvestable window, or add a
   real holiday date field to catalog provenance and map it through
   `runDayFromCalendarDate` (e.g. Valentine's = 351, Mother's Day ≈ 70–76).
2. Align `harvestPeakDay` with late season inside the cut window or remove the
   discount.
3. Increase the pulse magnitude above the noise band or shorten its width so
   the pulse is actually observable in the seeded close.
4. Do not add a docs-only "holiday" label: the fix must land in the profile the
   sale path reads.
