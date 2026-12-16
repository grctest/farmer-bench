# Stage 4 — Standstill gate

Question: does `saleGateForHerd` block an ineligible cull, or only emit an advisory notice?

## What works

- **source-verified** `saleGateForHerd` (`src/farmbench/engine/livestock-cohorts.ts:1706-1800`) returns `allowed` plus a coded reason: `WITHDRAWAL_BLOCKED`, `WITHDRAWAL_ACTIVE`, `COHORT_MIXED_WITHDRAWAL`, `QUARANTINE_BLOCK`, `STANDSTILL_BLOCK`, `DEADSTOCK_NOT_SALEABLE`, `ANIMAL_NOT_FOUND`, with blocked ids and withdrawal ticks.
- **source-verified** It is called by the live-head gate in `sellLivestock` (`registry-livestock.ts:1649-1670`) and by the shared `liveHeadSaleGateBlock` (`livestock-sale-gate.ts:648`), plus observation alerts (`observe-alerts.ts:4179`).
- **source-verified** A blocked gate returns before any cash or inventory mutation in `sellLivestock` (`:1670`).
- **source-verified** Dead animals named in a sale are rejected with `DEADSTOCK_NOT_SALEABLE` before any posting (`registry-livestock.ts:2860-2885`).

## What is broken

- **source-verified** The gate returns the blocked ids but the tool response spreads the gate object; it does not always include an `enablingTool` for treatment/standstill expiry (the observation alert path does add causes).
- **source-verified** The per-animal withdrawal check requires `animalIds`; a herd-level sale with mixed withdrawal is blocked as a whole, which can strand clean animals unless the agent names them.

Fix: include enabling tools/per-animal clean selection in the refusal payload.
