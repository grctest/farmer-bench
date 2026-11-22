# Stage 4 — Discounts

A missed pickup must discount the animal sale, and the discount must be driven by heat/rain delay. **A real discount exists and posts to cash, but it is a flat 10%/15% haircut that is not calibrated to how bad the weather was or how long the delay grew, and it never appears in observation before settlement.** [[lat.md/events-markets#Markets and prices]] [[lat.md/marketing-channels#Marketing channels]]

## What works

- On a miss, `processorPickupOutcome` returns `penaltyPct = 15` for `WELFARE_REFUSAL` and `10` for `WEATHER`/`CAPACITY` (`src/farmbench/engine/livestock-health.ts:312-316`). The Night pass applies it to the scheduled receivable: `reducedAmount = max(0, round(amount × (1 − penaltyPct/100)))` (`src/farmbench/engine/livestock.ts:555-559,569-574`).
- The reduced `amountCents` is what `settleDueProcessing` later collects into cash (`src/farmbench/engine/market-system.ts:672-695`), so the discount reaches the ledger, not just a notice. Because the miss also reschedules ([stage 3](stage-3-delays.md)), the discount and delay travel together on the same item.
- `send_to_processing` already applies a state-derived *quality* discount chain before scheduling: live-weight grading for feedlot/swine/broiler, dressing shares, welfare premium, and a `transport` multiplier (`careful` 1.02 / `poor` 0.9; `markets.ts:1463-1521`). This shows the sale path can express graded price adjustments.

## What is broken or missing for an AI agent

- **The weather discount is flat and not weather-calibrated.** Both `WEATHER` and `CAPACITY` get 10% regardless of whether rain was 10.1 mm or 17 mm, or whether the heat was 35 °C or 39 °C (`livestock-health.ts:315-316`). The [stage 2] rain/heat signals are binary gates, not magnitudes, so the discount cannot scale with severity — no calibration band exists ([[lat.md/validity#Publication gates]]).
- **Delay does not deepen the discount.** A second miss on the rescheduled day applies the same flat 10%; there is no accumulated storage/weight-loss charge for the extra three days, even though holding fed animals costs feed and can change weight.
- **The discount is invisible before settlement.** Neither `buildObservation` nor any tool previews the pending discount; `get_processor_queue` shows slot capacity only (`markets.ts:1638-1646`). The agent sees `amountCents` on the schedule deadline (`observe.ts:1656-1671`) but not that it is about to be cut.
- **The `transport` lever is not expressible by a native caller.** The 1.02/0.9 multiplier is read from `transport`/`transportCondition` (`markets.ts:1497-1518`), but those keys are absent from the closed fallback schema (F-05), so the agent cannot use careful transport to protect the price.
- **Again, the section-4 sale bypasses it.** `sellLivestockProduct`'s price formula (`base_price × quantity × certification/welfare/honey/quality multipliers`, `registry-livestock-sales.ts:551-557`) has no pickup-discount term.

## How to fix

- Replace the flat `penaltyPct` with a bounded, documented function of precip/heat excess and `delayDays`, and add a per-day holding/weight-shrink charge for rescheduled animals; register the function as a calibration band.
- Expose `pendingDiscountPct`/`projectedPayoutCents` on the scheduled-item observation and through `get_processor_queue`.
- Add `transport`/`transportCondition` to the closed schema (or a hand-written schema) for `send_to_processing` so careful transport is reachable.
- Route the section-4 sale through the scheduled path so weather discounts reach `sellLivestockProduct` (F-01).

## Evidence

Source-verified: `livestock-health.ts:312-316`; `livestock.ts:555-574`; `market-system.ts:672-695`; `markets.ts:1463-1521,1638-1646`; `observe.ts:1656-1671`; `registry-livestock-sales.ts:551-557`. Runtime probe unavailable (environment EIO), see folder README.
