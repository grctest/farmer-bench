# Stage 12 — Profit, invariants and repeatability

## Question

Reconcile a fixed-seed 365-day year through line cost, labour, energy and sales; repeat a
second season to prove batch state, shelf life and grade distribution persist. Report
technical support and economic viability separately.

## Evidence matrix

| Gate | Source symbol | Evidence class | Result |
|---|---|---|---|
| Bench capital + per-pass cost | `POSTHARVEST_LINES.flower_grading` (`postharvest.ts:88`) | source-verified | capital 350,000¢; labour 12 min/kg × 30¢/min; energy 2¢/kg |
| Bench premium | `profile.valuePremiumPct = 15` | source-verified | 15 % of consumed value, booked `inventory`/`other_income` |
| Sale price authority | `market-sale-paths.ts#settledLotPriceCents` | source-verified | grade-driven; graded register price is a floor (`max(channelPrice, gradedRegisterPrice)`) |
| Bunch net weight | `flower-contract.ts#FLOWER_NET_WEIGHT_LB_PER_BUNCH` | source-verified | 0.8 lb cut_flowers, 1.2 lb sunflower_flowers |
| Cut-flower base price | catalog `cut_flowers` | source-verified | 650¢/bunch; sunflower_flowers 900¢/bunch |
| Night repeatability | `advanceStoredCropQuality`, `advancePostharvestNight` | source-verified | deterministic monotonic decay with an ordinal latch; state survives ticks/years |
| Second season | state survives year boundary | source-verified | lots/batches are ordinary persisted state; `processedDayKey` keys include yearIndex |
| Fixed-seed run | not executed | — | no operator authorization |

## Source-derived arithmetic (bench economics)

For one `cut_flowers` bunch (0.36287 kg):
- labour = 12 min/kg × 30¢/min × 0.36287 = **130.6¢**
- energy = 2¢/kg × 0.36287 = **0.73¢**
- total cost ≈ **131.4¢/bunch**
- premium = 15 % × 650¢ = **97.5¢/bunch**
- net NAV change ≈ **−33.9¢/bunch** (before cooler energy/handling 1,100¢/day)

A graded lot's sale still prices from the persisted florist grade and the channel; the bench
adds no sale-price uplift because `sell_direct` uses `max(channelPrice, gradedRegisterPrice)`
and the live direct channel price is already above the graded register price. So the bench is
a net cost at the published parameters (FG-03).

For the `bouquet` line: per raw kg, labour 40 × 25 = 1,000¢ + energy 60¢ = 1,060¢; yield 0.92
→ ≈1,152¢ per output kg against a 4,200¢/kg register — structurally positive before raw cost.

## Trace

- A repeated season lands on the same code paths (ordinary persisted state, no season-local
  reset of value-added/postharvest state); second-season behaviour is source-plausible but not
  runtime-confirmed.
- Profitability cannot be inferred from the benchmark's scripted reference or a single seed;
  both are explicitly out of scope here.

## Status

- **Outcome: technically repeatable in source, economically not viable as published** (FG-03).
- Evidence class: `source-verified` + `source-derived arithmetic`; runtime unprobed.

