# Stage 5 — Units and quality per zone

**Verdict: fully functional.** Bunch units survive per zone; mass/root paths refuse flower lots rather than convert them.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | inventory and harvest reads | source-verified |
| Reachable | pass | zone harvest | source-verified |
| Executed | pass | `withStandTelemetry` (`crop-zones.ts`), `dailyQualityProduct` (`phenology.ts`), flower quality snapshot at zone cut | source-verified |
| Effective | pass | lot unit `bunch`; `lotQuantityKg`/`rawLotQuantityKg` guarded; `consumeInventoryQuantity` and `isRootWeightUnit` reject non-root units | source-verified |
| Observable | pass | grade, turgor, vase life per zone alert | source-verified |
| Settled/durable | pass | units stored per lot | source-verified |

## Trace

- Engine: `withStandTelemetry` (`crop-zones.ts`), `dailyQualityProduct` (`phenology.ts`), `lotQuantityKg` (`postharvest.ts`), `rawLotQuantityKg` (`value-added-processing.ts`), `consumeInventoryQuantity`/`isRootWeightUnit` (`storage-logistics.ts`), `flowerBunchesToPounds` (`flower-contract.ts`).

## Notes

No `bu` fallback or root-weight conversion was found for flower lots: the mass helpers either reject or use the explicit bunch-to-pound conversion. No unit leak observed.
