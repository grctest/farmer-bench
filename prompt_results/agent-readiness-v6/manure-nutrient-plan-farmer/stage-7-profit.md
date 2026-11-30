# Stage 7 — Profit — manure and nutrient-plan farmer

**Stage verdict: Not verifiable (source-only).** Evidence: **source-verified** mechanism, **committed-artifact** baseline; runtime **not re-probed**.

## Evidence matrix

| Gate | Status | Evidence | Label |
|---|---|---|---|
| Settled and durable | source-supported | `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#computeNav`, `engine/state/invariants-extra.ts#assertManureStorageState`, `engine/state/invariants.ts#assertStateInvariants` | source-verified |
| Persona counterfactual | absent | no MMP/manure entry in `validity/persona-lanes.ts:41-112`; soil N/P/K lens at `lifecycle-drivers-environmental.ts:740-746` prices fields, not MMP fees/freight/compost | source-verified + committed-artifact |
| Repeatable and economical | not verifiable | no fixed-seed 365-day run | not re-probed |

## Complete trace

Filing/permit fees, storage/haul costs, overflow/runoff penalties, nutrient value and yield reconcile through the ledger/scoring seam. No dedicated manure persona lane prices compliance or nutrient return, and the committed reference leaves all three published seeds unprofitable. Technical support is reported separately from economics; no seed-1 or generic-reference profitability claim is made.

## Findings touching this stage

- No dedicated MMP/manure counterfactual lane (source-verified; economic viability not verifiable).

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Not verifiable — see the current-status gap in `findings-and-fixes.md`. Current relevant symbols: `src/farmbench/engine/manure-management.ts#mmpCadenceStatus`, `src/farmbench/engine/manure-management.ts#MmpCadenceStatus`. Historical stage analysis above is retained; no runtime probe was run.
