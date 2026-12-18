# Stage 7 — Per-zone quality and unique lot IDs

**Verdict: Fully functional** (source-verified), with one Low hardening note (FFZ-06: zone cut ledger not invariant-checked).

## Gates

| Gate | Result |
|---|---|
| Exposed | Lot id, `cutNumber`, `zoneId`, `grade` and `storageQuality.flowerQuality` published on inventory lots and `get_inventory`. |
| Reachable | Flower cut requires a state-derived grade via `harvestQualityOverlay`; missing overlay fails closed (`crop-zone-commit.ts:1048–1055`). |
| Executed | `harvestZone` refuses a flower lot without `flowerGrade` and `flowerQuality` (`crop-zones.ts:1295–1308`), then mints the id and stamps grade/quality. |
| Effective | Grade discounts and vase-life snapshot come from that zone's persisted stand; a cull in one zone cannot be relabelled as another zone's grade a because id/grade are engine-derived. |
| Observable/recoverable | `FLOWER_GRADES`, `GRADE_DISCOUNTS`, lot provenance; `flowerHarvestGrade` scores quality minus stress/heat. |
| Settled/durable | `flowerCutting`, `cutNumber` and grade persisted on lot/zone; grade immutable on later sale. |
| Repeatable | Cut-suffixed ids are unique per field/zone/crop/year/cut; year rollover pin prevents duplicate reset. |

## Evidence matrix

| Claim | Exact symbol | Class |
|---|---|---|
| Unique id encodes field/zone/crop/year/cut | `crop-zones.ts:1391–1392`: `L-${fieldId}-${zoneId}-${cropId}-Y${yearIndex}${cutSuffix}`, `cutSuffix = '-cut' + cutNumber` | source-verified |
| Cut number persisted on lot and zone | `crop-zones.ts#ZoneCommodityLot.cutNumber` (1128), `harvestZone:1430`; `crop-zone-commit.ts:1221–1223` copies it to inventory lot | source-verified |
| Grade from zone state, not caller | `crop-zone-commit.ts:1034–1055` `harvestQualityOverlay` → `flowerQuality`; `harvestZone:1352–1354` uses `input.flowerGrade` only from that engine path | source-verified |
| Flower grade ladder and discounts | `flower-contract.ts#FLOWER_GRADES` (33–39), `grade-discounts.ts#GRADE_DISCOUNTS`, `worstGrade` | source-verified |
| Quality snapshot and decay | `flower-quality.ts#evaluateFlowerQuality`, `#flowerHarvestGrade`, `#advanceFlowerQuality`; `FLOWERING_HEAT_RULES` via `#floweringHeatGroup` | source-verified |
| History keeps grade/cut/zone together | `crop-zones.ts#appendZoneHistory` (1489–1507), `field-zones.ts#appendZonedHistory` (414) | source-verified |
| Invariant gap for zone ledgers | `state/invariants.ts:1141–1177` field stands only; `invariants-advanced-systems.ts:387–389` zones crop-id only → FFZ-06 (Low) | source-verified |

## Complete trace

- **Public tool/action + schema:** no public tool supplies grade, lot id or cut number; `sell_*` tools resolve a persisted lot id.
- **Registration/availability:** market/specialty sale entries validate accepted grades per channel (`florist_direct` a/b/c, `flower_cull` cull only).
- **Handler:** `applyZoneDECommit` harvest case derives `flowerHarvest = harvestQualityOverlay(...)`, refuses a missing/mismatched overlay, passes `flowerGrade`/`flowerQuality` to `harvestZone`.
- **Engine mutation:** `harvestZone` computes `valueCentsPerUnit = referencePrice × (1 − dockRate) × valueFactor`, mints the cut-suffixed lot, appends zone history, increments the zone cut counter, resets GDD/quality.
- **Scheduler/Night:** cut labour keyed by `field:zone:cut` so two zones cannot dedupe; Night flower-quality decay writes the lot snapshot only.
- **Persisted state/invariants:** `flowerCutting` validity on field stands is checked; zone ledgers are not (FFZ-06).
- **Observation/alert:** lot grade/quality in `get_inventory`; expiry notices keyed by lot id (`flower-enterprise.ts#advanceFlowerEnterpriseNight`).
- **Ledger/NAV:** sale postings use the persisted grade and lot value, never a caller label.
- **Exact source symbols:** `crop-zones.ts#harvestZone/#ZoneCommodityLot/#appendZoneHistory/#assertFlowerCutRolloverReplay`, `crop-zone-commit.ts#applyZoneDECommit`, `flower-contract.ts#FLOWER_GRADES`, `flower-quality.ts#flowerHarvestGrade`.
- **Evidence class:** source-verified.
