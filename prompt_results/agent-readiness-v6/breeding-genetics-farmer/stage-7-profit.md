# Stage 7 — Profit — breeding and genetics farmer

**Stage verdict: Not verifiable (source-only).** Evidence: **source-verified** mechanism, **committed-artifact** baseline; runtime **not re-probed**.

## Evidence matrix

| Gate | Status | Evidence | Label |
|---|---|---|---|
| Settled and durable | source-supported | `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#scoreFarmRun`, `engine/state/invariants.ts#assertStateInvariants` | source-verified |
| Persona counterfactual | lane exists, proxy only | `validity/persona-lanes.ts:56,131,146`; `lifecycle-drivers-environmental.ts:1746`; `scenario-library.ts:847` | source-verified + committed-artifact |
| Economic gain in horizon | not verifiable | `scoreFarmRun` reads no EPD/inbreeding field; multi-year gain not priced | source-verified |

## Complete trace

Protocol/AI/transfer costs, gestation, calf crop, genetics value adjustments, cull proceeds and NAV reconcile through the ledger/scoring seam. The prior BG-14 lane sub-claim is **RESOLVED**: `v6-genetics-index-selection-farmer` is registered and runnable, but it is an admitted 90-day `proxy:true` synthetic-lot lane and does not settle genetic gain. One-year economics are separated from multi-year potential; no seed-1 or generic-reference profitability claim is made.

## Findings touching this stage

- **BG-14 — RESOLVED** (named proxy lane now exists; genetic gain still unpriced from source).

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Not verifiable — see the current-status gap in `findings-and-fixes.md`. Current relevant symbols: `src/farmbench/engine/livestock-breeding.ts#gestationLossProbability`, `src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty`, `src/farmbench/engine/livestock-cohorts.ts#MOVEMENT_RECORD_CAP`. Historical stage analysis above is retained; no runtime probe was run.
