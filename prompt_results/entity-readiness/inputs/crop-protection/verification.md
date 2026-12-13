# Verification: crop protection SKUs

## Fixed evidence setup

- Seed: **42**; ruleset: **current (`realism_v1`)**; opening scenario: **"standard diversified farm"**; horizon: **365 days**.
- No dispatcher probe was authorized. Nothing was executed; there are **no runtime-probed** claims.

## What was verified (source-verified)

- Catalog identity and price authority: `src/farmbench/catalog/data/products/crop_protection.json`; `src/farmbench/engine/input-market.ts:661, 751-831`.
- Purchase → delivery → inventory: `src/farmbench/engine/input-market.ts:595-932, 1048-1133`.
- Label table and gates: `src/farmbench/engine/application-constraints.ts:685-818, 1142-1861`; `src/farmbench/tools/work-order-label-checks.ts:328-510`; `src/farmbench/tools/registry/field-work.ts:366-465`; `src/farmbench/tools/registry/field-work-resistance.ts:100-273`.
- Booking and settlement: `src/farmbench/tools/registry-work-orders.ts:1790-2130`; `src/farmbench/engine/crop-operations.ts:209, 852-1364`; `src/farmbench/engine/crop-completion.ts:1710`.
- Agronomy efficacy/resistance: `src/farmbench/engine/agronomy.ts:500-730`.
- Observation/NAV/invariants: `src/farmbench/tools/registry/w3-read-tools.ts:224-260`; `src/farmbench/engine/observe.ts:339`; `src/farmbench/engine/observe-alerts.ts`; `src/farmbench/engine/scoring.ts:69-116`.

## What could not be verified

- Actual dispatcher success for any path (no probe).
- Economic return for seed 42 (no calibration, no run).
- Terminal-state reachability and second-season replay (no run).
- Full provider-schema key coverage for `spray_field` (the generated fallback table was not enumerated key by key).

## Queries used

File reads by path; content searches for `spray_field`, `createSprayWorkOrder`, `applySprayWorkOrder`, `resistanceFactorAfterSpray`, `resistanceStampAfterPass`, `CROP_PROTECTION_LABELS`, `CROP_PROTECTION_LABELS_BY_CROP`, `labeledProtectionProductsForCrop`, `annualMaxRateLPerAcre`, `LABEL_RATE_EXCEEDED`, `DUPLICATE_SPRAY`, `INCOMPLETE_TICKET`, `expiredStockOverride`, `changeoverReason`, `recordSprayResidue`, `sprayThresholdBlock`.

## Evidence-class summary

| Class | Used |
|---|---|
| source-verified | all findings and stage claims |
| committed-artifact | none |
| runtime-probed | none |
| historical | only to name prior caveats (F-02, F-03, F-I4) that were re-checked against today's source |

## Correction of prior caveats

- **`applySpray` premise**: stale; live handlers are `applySprayWorkOrder`, `createSprayWorkOrder` and `resistanceFactorAfterSpray` (PRO-1/PRO-2 audit those).
- **F-02 (strict/label mode opt-in)**: still true by design; standard mode prices pollinator/high-wind exposure while strict mode blocks.
- **F-03 (no SKU-attributable economics)**: still true (PRO-5).
- **"Max-rate hard-blocked in every mode"**: not reproducible for the `rate_l_ac` alias (PRO-1).

## Environment notes

- `lat check` was not run: the batch rules forbid the full check chain and `lat.md/` must not be edited.
- No Input/output error was encountered on any path read for this prompt.
