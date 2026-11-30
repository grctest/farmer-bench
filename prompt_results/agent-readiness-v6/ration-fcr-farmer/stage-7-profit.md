# Stage 7 — Profit — ration-and-FCR farmer

**Stage verdict: Not verifiable (source-only).** Evidence: **source-verified** mechanism, **committed-artifact** baseline; runtime **not re-probed**.

## Evidence matrix

| Gate | Status | Evidence | Label |
|---|---|---|---|
| Settled and durable | source-supported | `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#computeNav`, `engine/state/invariants.ts#assertStateInvariants` | source-verified |
| Persona counterfactual | lane exists, proxy only | `validity/persona-lanes.ts:42,131,146`; `lifecycle-drivers-environmental.ts:1746`; `scenario-library.ts:847` | source-verified + committed-artifact |
| Feed conversion priced into NAV | partially | `evaluateRation` reaches gain; FCR readout has no caller (RF-04) | source-verified |

## Complete trace

Feed purchases, storage loss, treatment cost, weight/condition, mortality, product/cull settlement and NAV reconcile through the ledger/scoring seam. The prior RF-02 lane sub-claim is **RESOLVED**: `v6-ration-fcr-farmer` is registered and runnable, but it is an admitted 90-day `proxy:true` synthetic-lot lane and does not price feed conversion. Technical support is reported separately from economics; no seed-1 or generic-reference profitability claim is made.

## Findings touching this stage

- **RF-02 — RESOLVED** (named proxy lane now exists; FCR economics still not priceable from source).

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Not verifiable — see the current-status gap in `findings-and-fixes.md`. Current relevant symbols: `src/farmbench/engine/calibrated-livestock.ts#normalizeCalibratedSpeciesId`, `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`. Historical stage analysis above is retained; no runtime probe was run.
