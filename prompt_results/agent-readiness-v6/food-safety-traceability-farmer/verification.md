# Verification — food-safety/traceability farmer

## What was verified

- `src/farmbench/engine/food-safety.ts` read in full (withdrawal matching, residue testing,
  traceability, hold/quarantine gate, shared outlet gate, disposal).
- `src/farmbench/engine/livestock-health.ts:140-249` (treatment records, withdrawal ticks,
  sale eligibility).
- `src/farmbench/engine/value-added-processing.ts:330-509` (graded-lot gate, inherited
  withdrawal, finished-good gate).
- Caller search for withdrawal/treatment/sale-gate symbols across `src/farmbench/engine`.

## What was NOT verified

- Runtime behaviour of any sale or processing path (not re-probed).
- Whether `withAutoRecordedWorkOrders` is called by the scheduler at runtime (M-37-C).
- 365-day season economics and a second clean/blocked cycle.

## rg queries used

- `export function recordTreatment|export function withdrawalTicksRemaining|export function checkLivestockSaleAllowed`
- `export function livestockSaleGate|procedureAdjustedSaleCents|withdrawal|sourceHerd`
- `recordContamination|...` (shared with prompt 36, confirms no spray-side withdrawal writer)

## Evidence summary

| Class | Count |
|---|---|
| source-verified | H-37-1, M-37-A, M-37-B, L-37-D |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | H-37-1 carried from the prompt's open list |

## Fixed setup

seed 42, current ruleset, opening scenario `standard diversified farm`, horizon 365 days,
runtime **not re-probed**.
