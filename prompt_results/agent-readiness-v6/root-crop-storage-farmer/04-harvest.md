# Stage 4 - Harvest (root quality onto the lot)

Config: seed 1 (no run executed), `realism_v1`, `standard` opening, 365 days / 1,460 ticks.

## Gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | `harvest_field` registered once in field_work. |
| Reachable | Pass | Mature stand, trafficable field, machine/operator, harvest window. |
| Executed | Pass (source) | Work order completes through `applyCropWorkOrderCompletion`. |
| Effective | Pass (source) | Cure outcome, grade, storability and quantity stamped on the lot. |
| Observable/recoverable | Pass | Mixed-field zone notices; PHI/frost gate refusals. |
| Settled/durable | Pass (source) | Lot is the single mint point; harvest summary persists. |
| Repeatable/economical | Not established | No run. |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Potato cure outcome returns storability 0.45-0.95 and 5/8/14/21 curing days from soil temperature | `src/farmbench/engine/crop-quality.ts#potatoCureOutcome` | SV |
| Cure outcome is consumed at harvest grading | `src/farmbench/engine/crop-quality.ts:965` (harvest path) | SV |
| Sugar-beet quality bands (sucrose 11-21%, tare 4-20%) | `src/farmbench/engine/crop-quality.ts#SUGAR_BEET_QUALITY_BANDS`, consumed at line 1001 | SV |
| Quality overlay is shared with the field explain view | `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay`; `src/farmbench/engine/observe-views.ts#harvestExplainView` | SV |
| Harvest is the lot-mint choke point | `src/farmbench/engine/harvest.ts#harvestToInventory` | SV |
| Harvest summary persists per field/crop-year | `src/farmbench/engine/harvest-summary.ts#upsertHarvestSummary` | SV |

## Trace

- Tool/schema: `harvest_field` (`*`), optional settings/header/zone scope.
- Availability: mature stand; trafficable; frost gate override where tender; qualified machine/operator.
- Handler/engine mutation: `applyHarvestCompletion` -> `harvestToInventory`; `storageQuality` carries `cropId`, `storability`, `curingDays`, `storedYearIndex`, `storedDay`.
- Scheduler/Night caller: scheduler completion; `applyRootFrostExposure` at Night (`src/farmbench/engine/agronomy.ts` Night pass).
- Persisted state/invariants: inventory lot quantity in root weight unit (`cwt`/`t`/`short_ton`), grade, storageQuality record; harvest summary validated by `src/farmbench/engine/harvest-summary.ts#assertHarvestSummaryState`.
- Observation/alert: explain block with yield limiters and quality split; mixed-field notice for skipped zones.
- Ledger/NAV settlement: lot value at reference price; harvest cost terms on the stand.
- Rejection/recovery: zone gates `ZONE_NOT_MATURE`, `ZONE_FAILED`, `ZONE_PHI_BLOCKED`; non-destructive.

## Notes

The root lot's `storageQuality` is the prerequisite `store_root_crop` checks (`NO_ROOT_QUALITY` when absent). Frost exposure at Night applies `rootFrostExposureLossPct` (0.5% per sub-zero degree, capped 5%) to unprotected root lots.
