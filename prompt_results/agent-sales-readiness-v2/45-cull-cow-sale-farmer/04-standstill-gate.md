# 04 — Standstill gate

**Question.** `saleGateForHerd`: does it block an ineligible cull, or only emit an advisory notice?

**Answer.** It blocks. The live path is a hard gate: seed-1 probes return `STANDSTILL_BLOCK` and `WITHDRAWAL_BLOCKED` with no cash or head movement. One dead branch sits inside `saleGateForHerd` itself (the `gateContext` arrival-standstill wrapper).

## What works

- `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd` is called by the unified gate `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` (line 719: `saleGateForHerd(herd, herd.treatments ?? [], currentTick, animalIds)`), which is wrapped by `src/farmbench/tools/livestock/registry-livestock.ts#liveHeadSaleGateBlock` and used by **both** public cull outlets (`sellLivestock` and `cull_livestock`).
- `livestockSaleGate` runs the gates in a hard order before any settlement: clinical sickness → working-animal → arrival standstill (`arrivalStandstill`) → disease quarantine → bought-in quarantine → material-vector episode → standstill radius / control zone → `saleGateForHerd` (withdrawal) → deadstock → movement certificate → broiler maturity.
- Seed-1 probe with a `purchase` movement dated today:
  - `manage_livestock action:sell` → `STANDSTILL_BLOCK`, `reason: 'arrival 0 days ago: standstill blocks the quick sale'`, `enablingTool: 'manage_livestock action:standstill_status'`, `daysRemaining: 6`
  - `cull_livestock` → identical `STANDSTILL_BLOCK`
- Seed-1 probe with a treatment `withdrawalTicks: 8` at tick 0:
  - `manage_livestock action:sell` → `WITHDRAWAL_BLOCKED`, `withdrawalTicksRemaining: 8`, `blockingTreatmentId: 'TRT-H-WD-0'`, `withdrawalCause.daysRemaining: 2`, `enablingTool: 'manage_livestock action:inspect'`
- On block, the handler returns before `removeHeadAndValue` and before `postLedgerEntry`: probe `handoff` shows `state` unchanged (no head or cash mutation).
- `saleGateForHerd` also blocks `DEADSTOCK_NOT_SALEABLE`, `QUARANTINE_BLOCK`, `ANIMAL_NOT_FOUND`, `WITHDRAWAL_ACTIVE`, `COHORT_MIXED_WITHDRAWAL` (source-verified).

## What is broken or missing

- **`saleGateForHerd`'s `gateContext` branch is dead code (`F-07`).** The function has an optional `gateContext?: { movements, clockOrdinal }` that runs `arrivalStandstill` again (lines ~1834–1850), but `rg gateContext src/` shows **no caller anywhere passes it** — the live `livestockSaleGate` call omits it and performs the arrival standstill itself at the top. Two copies of the same rule; only the outer copy runs.
- The `saleGateForHerd` gate does not itself expose a human-readable reason for `QUARANTINE_BLOCK` (`reason: 'herd X sale blocked by withdrawal gate'` is emitted by `livestockSaleGate` even for non-withdrawal codes). The per-code reason lives in the outer gate; the inner code is still correct.
- By design `saleGateForHerd` does **not** block an economically poor cull (e.g., culling a prime dairy cow): `cullClassForHerd` is advisory. This is consistent with `lat.md/livestock.md` (the gate is withdrawal/quarantine/deadstock, not economics) and not a defect.

## Status

- Evidence class: `source-verified` + `runtime-probed (seed 1)`
- Outcome: **works** (hard gate); one dead duplicate branch to clean up.
