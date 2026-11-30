# Stage 5 — Repair cost

Question: is the burst repair really charged and settled?

## Design intent

`lat.md/land-water.md` / `lat.md/finance.md` define the emergency repair and its ledger posting.

## What works (source-verified)

- `BURST_PIPE_REPAIR_COST_CENTS = 65,000` (`water-rights.ts:659`) is returned by `burstPipeOutcome` (`:725`). The Night close posts the charge through `agronomy-charges.ts#settleAgronomyCharges`; `repair_burst_pipe` (`infrastructure.ts:542-636`) honours `costAlreadyPosted` so the same burst is not charged twice (`settledFrom` in result data at `:627-630`).

## What is broken / missing for an AI agent

- No settlement defect remains. Two Low observation gaps persist: `burstCostPosted` is read via a local cast (`infrastructure.ts:580-582`) rather than a typed field (`field-state.ts:271` types only `burstUntilDay`), and the `OK` result data (`:625-631`) omits `burstUntilDay`/days remaining.

## How to fix

Add `burstCostPosted?: boolean` to the typed field state and include `burstUntilDay` and `daysRemaining` in the tool result.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **functional with documented gaps** against current source: `BURST_PIPE_REPAIR_COST_CENTS = 65,000` (`water-rights.ts:659`) is returned by `burstPipeOutcome` (`:725`). The Night close posts the charge through `agronomy-charges.ts#settleAgronomyCharges`; `repair_burst_pipe` (`infrastructure.ts:542-636`) honours `costAlreadyPosted` so the same burst is not charged twice (`settledFrom` in result data at `:627-630`). Governing symbols re-verified in `src/`: `fieldInfrastructureServiceFactor`, `dailyWeather`, `weatherYearFor`. Leading caveat: [Medium] `servicePivot` still does not winterise and no paired priced lens exists.
