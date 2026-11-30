# Harvest and sale — chicken farmer

**Verdict: Fully functional for technical settlement — economics unproven (CHK-01).** Evidence: source-verified (runtime not re-probed).

## Evidence matrix

| Gate / claim | Current source | Status | Evidence |
|---|---|---|---|
| Exposed | `sell_product`, `process_livestock`, `send_to_processing`, live sell/auction | all outlets registered | source-verified |
| Egg units | egg/dozen conversion (`registry-livestock-sales.ts`) | integer integrity | source-verified |
| Lot mint | `process_livestock` → `spent-hens`/`meat-chicken` (`animal-care.ts`) | live | source-verified |
| Sale gate | unified `livestockSaleGate`, `removeHeadAndValue` | every outlet | source-verified |
| Settlement | one-time cash/receivable/NAV, caller price ignored | engine quotes | source-verified |

## Trace

All sale outlets enforce the same gates and post once; egg/dozen and head/lb integrity hold. No persona profitability is inferred from this (CHK-01).

## How to fix

Add layer/broiler-only seed drivers to establish persona economics.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — CHK-01 remains open in current source. Current relevant symbols: `src/farmbench/engine/poultry.ts#poultryNextActions`, `src/farmbench/engine/poultry.ts#poultryFlockObservation`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`. Historical stage analysis above is retained; no runtime probe was run.
