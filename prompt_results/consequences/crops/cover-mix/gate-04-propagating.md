# Gate 4 — Propagating (`cover_mix`)

Verdict: **Partially pass** [source-verified]. The soil-legacy effects reach the following cash stand through real callers, but only when termination records history; two termination routes leave no history at all.

## Trace tuple

- **Public tool/action and schema**: `terminate_crop` (work order), `terminate_intercrop`, `harvest_field` on cover, `plant_field` for the follower.
- **Registration/availability predicate**: as Gate 1.
- **Handler**: `applyCoverTermination`, `terminateIntercrop`, `applyHarvestCompletion`; follower side `createPlantingWorkOrder` → `plantingRotationQuality`.
- **Engine mutation**: `fieldHistory` / `zone.priorCropHistory`; `soil.nitrogenKgHa`; `weedSeedbank`.
- **Scheduler/Night caller**: scheduler completion loop; agronomy tick (`soilMemoryYieldFactor` on the follower stand) [`agronomy.ts` 1834-1843].
- **Persisted state**: `field.fieldHistory` (bounded 4 seasons), `zoneHistories`, `zone.priorCropHistory`, `weedSeedbank`, soil N.
- **Observation/alert**: field status `fieldHistory`, `weedSeedbank`, rotation hints; `intercropAlerts`.
- **Recovery action**: terminate earlier, plant a different successor, weed control (`controlled` in `advanceWeedSeedbank`).
- **Buyer/disposal gate**: n/a for the growing follower.
- **Ledger/NAV settlement**: follower yield/quality change settles through harvest; service credit settles cash.
- **Exact source symbols**: `withFieldHistoryOncePerCropYear`, `mergePriorCropHistoriesToField`, `mergeFieldZoneHistoriesToField`, `plantingRotationQuality`, `refinedRotationQualityFactor`, `rotationWeedPressure`, `soilMemoryYieldFactor`.
- **Evidence class**: source-verified.

## Propagating paths (live)

| Carrier | Caller | Effect on follower |
|---|---|---|
| `fieldHistory` last = `cover_mix` | `plantingRotationQuality` at plant [`registry-work-order-planting.ts` 1537, 2112; `field-history.ts` 638-657] | `refinedRotationQualityFactor` ×1.02 for an eligible successor and `rotationWeedPressure` −0.05 [source-verified: `crop-quality.ts` 667-676, 1752-1776] |
| soil N banked at termination | `applyNutrients` at termination; crop uptake on the follower | N available to the next stand's demand curve |
| `weedSeedbank` | `soilMemoryYieldFactor` on every stand [`agronomy.ts` 1834-1843; `yield.ts` 377-386] | `1 − 0.15 × seedbank` yield factor (up to −15%) |
| service credit | `postLedgerEntry` cash/other income | +5,000¢/ac cash → NAV |
| termination work order | scheduler capacity | crew/machine hours consumed |
| grazing | `grazeCoverCrop` labour posting | cash cost only (no crew-hour debit) |

## Failures

- **History propagation is route-dependent.** `terminateIntercrop` writes no field history [`intercropping.ts` 455-469], and the cover harvest branch returns before history [`crop-completion-harvest.ts` 609-636]. Only the `terminate_cover` work-order route writes `cover_mix` history (whole-field directly, zoned through `mergePriorCropHistoriesToField`) [`crop-operations.ts` 1499-1506; `crop-zone-commit.ts` 211-240]. Terminating through the tool the alerts name therefore forfeits the +2% quality and −0.05 weed legacy.
- **History is one row per year.** `withFieldHistory` replaces any record with the same `yearIndex` regardless of crop [`field-history.ts` 24-46], so a later record for the year can overwrite the cover row that carries the follower credit or the service-credit dedupe.
- **Seedbank pressure does not spread to other fields**, only forward on the same field; that is the documented four-season bound, not a bug, but it limits the "spread" claim.
