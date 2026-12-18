# Gate 4 — Propagating (canola)

Verdict: **Partial** (source-derived; not re-probed).

Canola damage propagates to hives, co-stored lots, specialty buyers and the following rotation crop through real callers. Neighbour-field spread is explicitly out of scope in the engine and does not propagate.

## Trace tuple

| Tuple field | Evidence |
|---|---|
| Public tool/action and schema | `spray_field`, `manage_bees`, `store_grain`, `settle_specialty_contract`, `plant_field` (next season). |
| Registration and availability predicate | `TOOL_REGISTRY` / `availableToolsForState`. |
| Handler | spray/bees/storage/specialty/plant handlers. |
| Engine mutation | Apiary tick (`src/farmbench/engine/bees.ts#createApiarySystem:1052`) debits colony health on uncoordinated spray drift (`:1210-1241`, `:1344-1350`); storage co-location (`market-system.ts:566-601`, `drying.ts#coStoredMycotoxinRisk:1541`); specialty identity (`markets-specialty.ts:1142-1227`); rotation history (`field-history.ts#rotationPathogenPressure:1722`, `#rotationWeedPressure:1752`). |
| Scheduler/Night caller | apiary system in the tick set (`systems.ts`); market Night; scheduler. |
| Persisted state | colony `healthPct`/mite level; sibling lots' `coStoredMateRiskIndexes`; lot `specialtyIdentity`; `fieldHistory`. |
| Observation/alert | bloom-drift alert (`observe-alerts.ts:1586-1610`); co-storage risk readout (`drying.ts#grainStorageRiskReadout:1755`); rotation hints in field status. |
| Recovery action | reposition hives, isolate wet lot (`CO_STORAGE_ISOLATION_COST_CENTS`), sign real specialty contract, rotate. |
| Buyer/disposal gate | Gate 8. |
| Ledger/NAV settlement | Gate 9. |
| Exact source symbol | See rows. |
| Evidence class | source-verified. |

## Propagation paths

| From | To | Caller | Bound |
|---|---|---|---|
| canola spray at bloom | foraging colonies lose health (`driftHealthLoss`), beekeeper standing hit | `bees.ts#createApiarySystem` (`:1210-1241`) | one exposure per colony per day (`lastDriftExposureOrdinal`) |
| wet canola lot in a bin | co-stored lots gain mate risk indexes and mixing loss | `market-system.ts:633-641`; `storage-logistics.ts#binMixingSpoilageShare:1217`; `drying.ts#applyCoStoredRiskIndexesNight:1607` | spread > 2 points only; share ≤ 0.25 |
| canola field identity failure | specialty buyer refuses premium; failed-lot diversion at commodity−40¢ | `specialty-contracts.ts#specialtyIdentityGates:1190`; `markets-specialty.ts:1159-1226` | one outlet, no caller override |
| canola history | following canola crop: interval 2 years, same-crop pathogen/weed pressure | `crop-quality.ts#ROTATION_INTERVAL_YEARS:1672-1690`, `#rotationPathogenPressure:1722` | factor clamped 0.72–1.05 |
| canola residue | unharvested marker (only pumpkin/dry bean) | `field-history.ts#UNHARVESTED_HISTORY_MARKERS:689-694` | **canola does not propagate here** |

## Notes

- Neighbour spread is not implemented: `src/farmbench/engine/infrastructure-assets.ts#OFF_FARM_SPREAD_SCOPE` and `#offFarmSpreadPolicy` place off-farm spread out of scope; hives are the in-farm coupling.
- No pest profile exists for canola (`PEST_PROFILES` in `src/farmbench/engine/pests.ts:339` has no canola row), so disease/pest pressure cannot propagate between canola fields (finding C1).
- No dispatcher call was executed.
