# Stage 7 — Profit

**Question:** Can a fixed-seed 365-day no-hire year reconcile owner hours, machinery/fuel, inputs, injury downtime and sales to cash and NAV, and repeat with terminal state and invariants?

## Evidence matrix

| Claim | Source | Class | Status |
|---|---|---|---|
| `postLedgerEntry` balanced; cash recomputed | `src/farmbench/engine/ledger.ts#postLedgerEntry` line 141, `#assertLedgerBalanced` line 223 | source-verified | Pass |
| `assertStateInvariants` at commit | `src/farmbench/engine/state/invariants.ts` line 104 | source-verified | Pass |
| `scoreFarmRun` NAV includes relevant buckets | `src/farmbench/engine/scoring.ts` line 968 | source-verified | Pass |
| Scripted driver is a dated artifact, not solo evidence | `src/farmbench/runner/scripted.ts#runScriptedFarmYears`; `README.md:3–5` | committed-artifact | Pass |
| Owner labor cost is zero (constraint is hours) | `src/farmbench/engine/labor.ts#OWNER_LABOR_COST_CENTS_PER_HOUR` line 280 | source-verified | Pass |
| Solo seed-1 positive margin | Not probed | not re-probed | Open |

## Trace

- **Inputs:** owner hours, machine purchase/lease/fuel/repair, inputs, injury downtime, sales.
- **Settlement:** work-order costs at activation, sale cash/receivables, Night finance obligations; no wages (owner cost 0).
- **Persistence:** `state.finance`, `state.ledger`, `state.machinery`, `state.workOrders`, `state.extendedSystems.wellbeing`.
- **Invariants:** general state invariants plus owner/capability consistency at commit (source-verified; runtime not observed).
- **Scoring:** `scoreFarmRun` includes machinery, inventory, cash and liabilities; reference flags checked bidirectionally (committed artifact).
- **Repeatability:** a second owner-operated cycle is structurally supported; terminal state not probed.

## What works

Economics are honest about the solo constraint: owner hours are free in cash terms but strictly bounded, so a no-hire strategy cannot hide a payroll cost. All postings are balanced and NAV includes machinery and inventory, so a profitable solo year is at least structurally possible.

## What is broken or missing

**Economic viability is unverified.** The scripted year is a mixed crop-and-layer driver and is a committed artifact, not a no-hire proof; it is unprofitable on seed 1. No dispatcher probe was run, and no seed-specific solo margin is published. A long injury recovery can auto-cancel resumable orders (stage 5), compounding downtime losses.

## Fix

Add a seed-1 no-hire driver with asserted positive NAV, bounded owner hours and an injury-recovery scenario; do not infer solo profitability from the scripted reference.

## Regression scenarios

- **Positive:** a 365-day no-hire run reaches terminal day 365 with owner-only bindings, a balanced ledger and positive NAV.
- **Negative:** an injury that exceeds the 21-day stale threshold cancels a resumable order and the loss is visible in NAV with a specific notice.
