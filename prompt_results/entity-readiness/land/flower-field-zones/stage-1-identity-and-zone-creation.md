# Stage 1 — Identity, catalog and zone creation

**Verdict: Fully functional** (source-verified). No finding.

## Gates

| Gate | Result |
|---|---|
| Exposed | `set_management_zones`/`get_management_zones` registered in `tools/registry/advanced-systems.ts` (management-zone group); zone seam is phase `'*'` read and an operations mutation. |
| Reachable | `createFieldZones` called from `advanced-systems.ts:2743` after `parseZoneDefinitions` validates ids/acres against the catalog; standard opening materialises two zones per field (`scenario.ts#buildOpeningStripZonesForField`). |
| Executed | `createFieldZones` is the single atomic writer for `zones`, `zoneSoils`, `zoneHistories` (`field-zones.ts:463–525`). |
| Effective | Bounded zones persist with soil class, acres, yield potential and crop history. |
| Observable/recoverable | `describeFieldZones` (`field-zones.ts:528`) and `get_management_zones` publish zoneCount, headland, yieldFactor and raw zones; invalid plans return `VALIDATION_ERROR`. |
| Settled/durable | Zones are `FarmState.fields[].zones`, covered by canonical snapshot/invariants. |
| Repeatable | Deterministic builders; repeated valid build is idempotent on state shape. |

## Evidence matrix

| Claim | Exact symbol | Class |
|---|---|---|
| Both flower ids are catalog-legal | `catalog/schemas.ts#CROP_IDS` lines 60–61; `FLOWER_CROP_IDS` line 69 | source-verified |
| Flower catalog rows resolve with Celsius GDD and cut windows | `catalog/data/crops/cut_flowers.json` (`base_c: 5`, `to_maturity_c_days: 650`), `sunflower_flowers.json` (`6.7`, `720`) | source-verified |
| Zone count bounded 1..6 | `engine/field-zones.ts#FIELD_ZONES_MIN` (31), `#FIELD_ZONES_MAX` (34), `#assertFieldZones` (73) | source-verified |
| Acre tolerance and headland | `#ZONE_ACRES_TOLERANCE` (41), `#headlandAcres` (58), check at 167 | source-verified |
| Atomic creation/persistence | `#createFieldZones` (463–525) writes zones/zoneSoils/zoneHistories together | source-verified |
| Builders from samples/plan | `#buildFieldZonesFromSamples` (315), `#buildFieldZonesFromPlan` (382) | source-verified |
| Zone can hold flower crop and cut counter | `engine/state/realism-contracts.ts#ZoneState` (12–55): `cropStand?: CropStand` (33) whose `flowerCutting` carries `cutsThisYear`; `priorCropHistory` (50); `standStatus` (46) | source-verified |
| Field carries zones | `FieldState`/`FarmState.fields[].zones` consumed throughout `field-zones.ts`, `crop-zones.ts` | source-verified |

## Complete trace

- **Public tool/action + schema:** `set_management_zones` (advanced-systems.ts, order near 115) accepts field id + zone definitions; `get_management_zones` read tool publishes bounded zone rows (25/page).
- **Registration/availability:** both in `TOOL_REGISTRY` via `advancedSystemsToolEntries`/management-zone group; read entry phase `'*'`.
- **Handler:** `advanced-systems.ts:2737–2761` → `parseZoneDefinitions` → `createFieldZones` → `describeFieldZones` result.
- **Engine mutation:** `createFieldZones` replaces the field's `zones`, `zoneSoils`, `zoneHistories` in one state object.
- **Scheduler/Night:** none required for creation; `advanceAllZones` consumes persisted zones from the agronomy tick.
- **Persisted state/invariants:** `FarmState.fields[].zones`; `invariants-advanced-systems.ts` enforces 1..6 zones, yield potential 0..200, population 0.2..1.5, row spacing 0.15..1.0.
- **Observation/alert:** `get_management_zones`, `describeFieldZones`.
- **Ledger/NAV:** zone-growing lines feed `computeNav` (covered in stage 11).
- **Exact source symbols:** `field-zones.ts#FIELD_ZONES_MIN/#FIELD_ZONES_MAX/#assertFieldZones/#createFieldZones/#buildFieldZonesFromSamples/#buildFieldZonesFromPlan/#describeFieldZones`; `schemas.ts#CROP_IDS/#FLOWER_CROP_IDS`.
- **Evidence class:** source-verified throughout.
