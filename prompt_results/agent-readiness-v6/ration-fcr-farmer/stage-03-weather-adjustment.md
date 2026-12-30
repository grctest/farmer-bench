# Stage 3 — Weather adjustment

**Verdict: Partially functional (source-verified; not runtime-probed).**

## Tool surface and trace

| Gate | Public tool / action | Schema & registration | Handler | Mutation | Observation | Evidence |
|---|---|---|---|---|---|---|
| Exposed | `manage_livestock action=water` (`M/A/E`) | description at `livestock.ts:133-136`; generated keys include `waterAction`, `quantityL`, `troughSpaces`, `flowLpm`, `heated` | `waterLivestock` `registry-livestock.ts:2098-2530` | fill / test / treat / thaw / repair | returns sizing, frozen fraction, QC | source-verified |
| Exposed | `manage_water` (`M/A/E`) | `livestock.ts:238-246`; available when `state.livestock.length > 0`, prerequisite `livestock` | wrapper sets `action: 'water'` and delegates to `manageLivestock` | same | same | source-verified |
| Reachable | fill/test/treat/thaw/repair | requires `state.structures` `water_system` present; `status.failed` blocks all but `repair` (`registry-livestock.ts:2140-2160`) | — | — | — | source-verified |
| Effective (freeze) | `waterFreezeFraction` | `livestock-reserves.ts:100-110`; applied in `waterSystemStatus` (`water-operations.ts:289-297`) and `herdHasTickReserves` (`livestock-tick.ts:406-436`) | tick computes `supplyL = reserve × (1 − freeze) × serviceFactor` → `waterSufficiency` → production/mortality | persisted `waterReserveL` | `STOCK_WATER_FROZEN` notice names `heat_trough` / thaw | source-verified |
| Effective (heat intake) | `heatIntakeFactor` / `thermalBandsForDay` | `livestock-ration.ts:936-1010, 1122-1164` | `herdDiscipline` (`heatFactorForHerd`) and `finalizeHerdTick` (immune/humidity/density/water levers) consume persisted state; no caller args | persisted `healthPct`, `avgWeightKg`, yield | `heatNotices`; `serviceFactor` | source-verified |
| Effective (trough sizing) | `sizeWater` | `livestock-ration.ts:474-506`; consumed at `registry-livestock.ts:2498` and `livestock-husbandry.ts:482-495` | undersized troughs add health penalty and lower `waterQuality.qualityScore` to 0.7 on fill | persisted `waterQuality.troughSpaces`, `flowLpm` | `WATER_UNDERSIZED` code + note | source-verified |
| Recovery | failed `water_system` | — | `manage_livestock action=water waterAction=repair` (`registry-livestock.ts:2404-2458`) restores `state.structures` condition to 100 for a published cost; `repair_structure` needs a bound construct order; `repair_infrastructure_asset` only sees pump/well assets (`registry/infrastructure.ts:335-343`) | — | refusal names `repair_infrastructure_asset` — wrong tool for structure leg (**RF-08**) | source-verified |

## Checks

- **Thermal read** (`get_winter_ration`): exposes `ration`, `waterHeated`, enabling tools. But `tMinC`/`shelterKind` are caller-supplied and override the weather read; `silageQuality` is read but not in the schema. **RF-05.**
- **Freeze → intake:** `waterSystemStatus` multiplies frozen reserve out of `supplyL`, and `herdHasTickReserves`/`herdSufficiency` carry `waterSufficiency` into `updateLivestock` production and shortfall mortality (`livestock.ts:236-252`). Source-verified.
- **Repair path:** for a `water_system` structure failure the actual reachable recovery is the bundled `waterAction: 'repair'` (hint present) or `repair_structure`; the `enablingTool` field points at `repair_infrastructure_asset`, which cannot resolve a structure id. **RF-08 (Medium).**

## Stage verdict

Heat and frozen-water effects are live and consumed by the tick, with trough sizing carried into the herd discipline. The recovery pointer for a failed water structure is misdirected (RF-08) and two read paths accept caller thermal overrides (RF-05).
