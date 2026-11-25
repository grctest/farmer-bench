# Stage 5 — Repair cost

**Question:** is the repair really charged and settled (`BURST_PIPE_REPAIR_COST_CENTS`)?

## What works

- `BURST_PIPE_REPAIR_COST_CENTS = 65_000` (`src/farmbench/engine/water-rights.ts:564`) is the single price authority. `burstPipeOutcome` returns it (`:630`), `totalBurstRepairCostCents` sums outcomes (`:636-643`), and the live agronomy tick settles through `settleAgronomyCharges({ burstRepairs })` (`agronomy.ts:1267-1275`), which posts balanced ledger entries and debits cash (`:1280-1286`).
- The old conflicting 45,000¢ duplicate is fixed: `resolveNightEmergency` now takes `BURST_PIPE_REPAIR_COST_CENTS` for `burst_pipe` (`src/farmbench/engine/labour-management.ts:18,275`).
- `repair_burst_pipe` also derives its cost from `burstPipeOutcome` (`:383-390` in `registry/infrastructure.ts`) rather than a copied constant, and checks cash before posting.
- Observation reports `burstCostEstimateCents` from the constant (`observe-views.ts:1134`), so the agent can see the exposure.

## What is broken / missing for an agent

- `resolveNightEmergency` is still dead code (no production callers outside its definition), so there are two published code paths for one charge; a future wiring could double-post the $650 alongside the nightly settlement.
- Because the burst stamp is never persisted (stage 4/6), the `repair_burst_pipe` tool cannot actually be used; the only charge that occurs is the automatic nightly one. The agent has no paid decision to make.

## How to fix

Retire the dead `burst_pipe` kind from `resolveNightEmergency` or route it through `totalBurstRepairCostCents` with a single posting authority; add a regression asserting exactly one $650 debit per field-year whether or not the agent calls `repair_burst_pipe`.

**Docs:** `lat.md/finance-night.md#Lifecycle and household`, `lat.md/finance#Ledger`, `lat.md/machinery-labor.md#Hiring, morale, and comp`.
