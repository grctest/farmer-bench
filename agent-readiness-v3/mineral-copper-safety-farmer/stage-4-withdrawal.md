# Stage 4 — Withdrawal: copper withdrawal-day gating on sales

## Intended behavior (from lat.md)

"withdrawal periods gate sale"; `withdrawalTicksRemaining` gates sale on the longest outstanding course, and food-safety tests/withdrawal block animal and crop sales (`lat.md/livestock-systems.md#Disease and health`, `lat.md/compliance-trade.md#Food safety`). The persona must honour 28 days after a copper dose.

## What works now (seed-1 probe)

- The copper dose stamps a real withdrawal: herd-level treatment with `withdrawalTicks = 28 × 4 = 112`, or per-head `withdrawalUntilDay` stamps under cohort/individual detail (`src/farmbench/engine/livestock-nutrition.ts:482-483,536-642`).
- **The clock is visible before the sale.** `get_observation().readiness.herdCare` returned `[{herdId:'H-002', withdrawalTicks:112, ...}]` immediately after dosing (`src/farmbench/engine/observe.ts:811-815`, `src/farmbench/engine/livestock-health.ts:62-70`).
- **The gate blocks the sale.** `manage_livestock` action `sell` returned `WITHDRAWAL_BLOCKED` with `withdrawalTicksRemaining: 112` and `blockingTreatmentId: TRT-H-002-32`, checked after arrival standstill and quarantine (`src/farmbench/tools/livestock/registry-livestock.ts:1272-1287`, `src/farmbench/engine/livestock-health.ts:88-118`). After 29 more days the same sale succeeded at catalog cull value (probe: 28,171 c gross, 27,326 c net; the caller's `priceCentsPerHead` is correctly ignored as catalog-controlled). `send_to_processing` shares the sale gate (`lat.md/livestock-systems.md#Movement, processing, and reportables`).

## What is broken or missing now

- **Withdrawal appears only in a nested observation slice** (`readiness.herdCare`), not on the herd's own observation row, and no alert fires when a sale is blocked or imminent. An agent that only reads `herds[]` misses it. (MC-04)
- **Gate order can mask the reason.** Arrival standstill is checked before withdrawal (`src/farmbench/tools/livestock/registry-livestock.ts:1255-1287`); a just-bought, just-dosed sheep herd returns the arrival code first, which is correct but means the copper lesson is only visible after the 6-day standstill clears. (Informational; not a defect.)
- **Feed-path copper does not gate sales** — see Stage 5 / MC-06.

## Exact fixes

1. Include `withdrawalTicksRemaining` on each `Observation.herds[]` entry in `buildObservation` (`src/farmbench/engine/observe.ts:678`) alongside the existing `readiness.herdCare` value.
2. Emit a `withdrawal` alert when a herd with head > 0 has `withdrawalTicksRemaining > 0`, naming the enabling read (`get_herd_status`) and the blocking treatment id (`src/farmbench/engine/observe.ts:1773`).
3. Make the sale-block payload name the copper cause when the blocking treatment product contains `copper_toxicity` (today it returns only ticks + treatment id), so the agent can connect the block to the earlier dose.
