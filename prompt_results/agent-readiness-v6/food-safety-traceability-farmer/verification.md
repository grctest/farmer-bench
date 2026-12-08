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

## Enhancement pass

Re-verified against current `src/farmbench` (source-verified; no runtime probe):

- H-37-1: `matchingWithdrawalActive` at `food-safety.ts:75-100`; species fallback `:94-99`;
  processed-product early `false` `:87-90`; multi-lot boolean fallback `:326-327`; extra
  caller `tools/registry/quotes.ts:828-839`. Confirmed.
- M-37-A: `sourceWithdrawalUntilTick` `value-added-processing.ts:414-431`; stored-tick gate
  `:457-467`; sale-time ids read only `sourceLot.sourceHerdId` `:450-456`. Confirmed.
- M-37-B: `traceabilityComplete` `food-safety.ts:382-405`; any-string origin `:399-403`.
  Confirmed; fix improved to require staged migration because the helper is shared.
- M-37-C: **invalidated** - `withAutoRecordedWorkOrders` is called at
  `tools/registry/scheduler.ts:1118`, and completed orders are logged via
  `recordCompletedWorkOrder` at `engine/scheduler/index.ts:2343-2346`.
- L-37-D: `lotConsumptionBlock` `food-safety.ts:816-857`; `withdrawalActive: false` at
  `:845`. Confirmed.

Could not re-verify: any sale/processing runtime behaviour, buyer-test draws at runtime, and
365-day economics (no dispatcher probe authorized; runtime not re-probed).

Queries used: `grep "export function (matchingWithdrawalActive|residueTestAcrossLots|traceabilityComplete|lotConsumptionBlock|...)"` over `food-safety.ts`; `grep withAutoRecordedWorkOrders|recordCompletedWorkOrder` over `src/farmbench`; `grep residueTestAcrossLots\(`; `grep sourceWithdrawalUntilTick|finishedGoodSaleGate`; direct reads of `food-safety.ts:50-405,805-880`, `value-added-processing.ts:330-479`, `livestock-health.ts:135-214`, `livestock-sale-gate.ts:150-224`, `registry-livestock-sales.ts:650-740`, `markets.ts:930-990`, `quotes.ts:805-854`, `operations-log.ts:120-199`, `scheduler.ts:1095-1129`, `scheduler/index.ts:2325-2354`.

Evidence-class summary: all enhancement-pass claims are **source-verified**. Dispositions:
4 confirmed, 0 corrected, 1 invalidated, 0 new.
