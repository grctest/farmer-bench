# Findings and fixes — weather-livestock-sale-logistics farmer

Severity-ranked; all claims **source-verified**, no runtime probe.

## F1 — HIGH — No forward-looking pickup risk reaches the agent

`observe.ts:913` types `processorPickupRisk`, but `observe-views.ts` (the source of `buildObservation`) never populates it. The only population site, `src/farmbench/tools/registry/foundation.ts:497`, derives it from `herd.pickupMisses` — a count incremented *after* misses (`livestock.ts:645`). An agent cannot see that tomorrow's forecast 30 mm rain will force a miss before confirming a `channel: 'processor'` sale.
**Fix:** compute the band in `observe-views.ts` by applying the `livestock-health.ts:309-320` thresholds to `forecastWeather` for the next due processing item, with the scheduled id/day in the payload.

## F2 — MEDIUM — `processorPickupRisk` is historical, mislabeled as risk

`foundation.ts:497` uses `pickupMisses >= 2`, so a clean farm reads `low` even on a 35 °C forced-miss day. Rename to `pickupMissHistoryBand` and reserve `processorPickupRisk` for the forward signal.

## F3 — MEDIUM — Two observation projections disagree

`foundation.ts#get_herd_status` and `observe-views.ts#projectHerdBlocks` compute overlapping fields with different formulas (e.g. dairy `dumpShare` is binary in `foundation.ts:480-485` but graded by `tankDumpShare` in `observe-views.ts:2196`; `predationRiskBand` is event-count in both). An agent calling different tools gets contradictory cold-chain/predation state.
**Fix:** make `foundation.ts` project through `observe-views.ts` helpers rather than duplicating derivations.

## F4 — LOW — No pre-emptive reschedule action

Once a pickup is booked, the agent cannot move `dueDay` before the risky night (`livestock.ts:616-668` only reschedules after a miss).
**Fix:** add `manage_scheduled action=reschedule_processing` with a bounded fee and a one-move-per-item cap.

## F5 — LOW — Validation error hides field path

`registry/disaster-aid.ts:148-169` (adjacent programs path) and similar catches collapse `RangeError`s to generic `VALIDATION_ERROR`; for sale logistics the analogous risk is opaque weight/channel rejection.
**Fix:** echo the failing argument name in `data.field`.

## Working mechanics

Weather→miss wiring (`livestock.ts:613-643` → `livestock-health.ts#processorPickupOutcome`); forced misses and graded discounts (`:309-355`); +3-day reschedule and reduced receivable (`livestock.ts:647-668`); ledger settlement of reduced amount (`market-system.ts:859-895`); `sellLivestockProduct` exposed via `sell_product`/`sell_direct` with catalog-controlled prices (`registry-livestock-sales.ts:356,383,423`); sale args expressible in generated schemas (`input-schema-fallbacks.ts:290-437,655-753`).
