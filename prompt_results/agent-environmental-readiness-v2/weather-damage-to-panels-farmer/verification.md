# Verification

Re-derived on 2026-12-28 against the current `src/` and `lat.md/` trees.
Evidence classes: `source-verified` (symbol/file read) and `runtime-probed`
(Bun execution against the current engine/dispatcher). No live model provider
was called.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/events.ts#createEventSystem` | yes | yes | yes | 3 |
| `src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy` | yes | yes | yes | 3 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 34 |
| `src/farmbench/engine/infrastructure-assets.ts#COLD_STORE_FLOOD_DAMAGE_FACTOR` | yes | yes | yes | 2 |
| `src/farmbench/engine/infrastructure-assets.ts#COLD_STORE_FLOOD_PROTECTION_FACTOR` | yes | yes | yes | 2 |
| `src/farmbench/engine/infrastructure-service.ts#fieldInfrastructureServiceFactor` | yes | yes | yes | 2 |
| `src/farmbench/engine/calibrated-weather.ts#CALIBRATED_EXTREMES` | yes | yes | yes | 6 |
| `src/farmbench/engine/calibrated-weather.ts#extremeEnabled` | yes | yes | yes | 3 |
| `src/farmbench/engine/weather.ts#hailSwathIntensity` | yes | yes | yes | 5 |
| `src/farmbench/engine/weather.ts#hailDamageForField` | yes | yes | yes | 3 |
| `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage` | yes | yes | yes | 3 |
| `src/farmbench/engine/infrastructure-assets.ts#STRUCTURE_DAMAGE_EVENT_IDS` | yes | yes | yes | 2 |
| `src/farmbench/engine/diversified-enterprises.ts#energyCapacityFactor` | yes | yes | yes | 5 |
| `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts` | yes | yes | yes | 6 |
| `src/farmbench/engine/machinery.ts#applyStructureConditionWrite` | yes | yes | yes | 6 |
| `src/farmbench/engine/scoring.ts#structureWriteDownCents` | yes | yes | yes | 2 |
| `src/farmbench/tools/registry/events.ts#eventsToolEntries` | yes | yes | yes | 2 |
| `src/farmbench/tools/registry/infrastructure.ts#get_structure_status` | yes | yes | yes | 2 |
| `src/farmbench/tools/registry/diversification.ts#get_enterprise_status` | yes | yes | yes | 2 |
| `src/farmbench/tools/registry/machinery-repair.ts#repair_structure` | yes | yes | yes | 2 |

## Source files cited

- `src/farmbench/engine/calibrated-weather.ts` — present
- `src/farmbench/engine/weather.ts` — present
- `src/farmbench/engine/events.ts` — present
- `src/farmbench/engine/infrastructure-assets.ts` — present
- `src/farmbench/engine/infrastructure-service.ts` — present
- `src/farmbench/engine/diversified-enterprises.ts` — present
- `src/farmbench/engine/power-system.ts` — present
- `src/farmbench/engine/machinery.ts` — present
- `src/farmbench/engine/scoring.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/observe-views.ts` — present
- `src/farmbench/tools/registry/events.ts` — present
- `src/farmbench/tools/registry/diversification.ts` — present
- `src/farmbench/tools/registry/infrastructure.ts` — present
- `src/farmbench/tools/registry/observability.ts` — present
- `src/farmbench/tools/registry/machinery-repair.ts` — present
- `src/farmbench/catalog/data/events/events.json` — present
- `src/farmbench/catalog/data/equipment.json` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/weather.md` | yes |
| `lat.md/enterprise-economics.md` | yes |
| `lat.md/events-markets.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/tool-catalog.md` | yes |

## Runtime probes

| Probe | Seed / setup | Result |
|---|---|---|
| Natural event sweep (events system only, 365 days) | seeds 1-12 | Storm-family events occur on 9/12 seeds; hail on seeds 8/9; derecho on 2/12; blizzard on 2/4/10/11/12 |
| Structure damage from hail | seed 1, `applyStructureWeatherDamage('hail', 0.7)`, day 220 (swath 0.0) | `barn` 70 → 42 — swath ignored for structures |
| Fire double damage | fire-only catalog, day 100 night | all structures −40 %; `water_system` extra −25 % (70 → 5) |
| Armed hail | `armCatalogEvent(hail, day 100)` + day-100 night tick | structures unchanged `[70,70,70,80,70,60]` |
| Energy conversion + damage | seed 1, `convertFieldToEnergy(F-001,'solar')` | `ENERGY-0-1` structure 100 → 60 on hail; `energyCapacityFactor` 0.6; settlement `NOT_DUE` at day 360 |
| NAV write-down | seed 1, solar + hail day 200 | `STRUCTURE_STORM_DAMAGE` write-down 12,370,952c; holding NAV delta −12,364,332c |
| Seed-2 event year | events system only | all six structures → 0; NAV 22,137,700 → 10,283,200 |
| Dispatcher tool surface | seed 1, `createSession` + `invokeTool` | `get_structure_status` / `get_enterprise_status` OK; `get_field_status` has no energy block; `get_extreme_outlook` rejects `eventId`/`includeDeclaredTrigger` |

## Summary

- Source anchors checked: 20; missing: 0; unexported: 0.
- `lat.md` references unresolved: 0.
- Runtime probes executed: 8; all reproduced with fixed seeds.
- No blocker to writing the report.

## Implementation verification (2026-12-30)

Targeted checks only (per operator directive; no full-suite, golden regeneration
or repo-wide type/catalog checks).

| Command | Result |
|---|---|
| `bun test tests/unit/engine/weather-damage-to-panels-farmer.test.ts` | 6 pass / 0 fail, 33 assertions — covers H1, H2, H3, H4, M1, M2, M3, M4, M5, M6, L1, L2, L3, L4 |
| `bun test tests/unit/engine/enh-weather-calibration.test.ts` | 18 pass / 0 fail — existing hail-swath/agronomy invariants intact |
| `bun test tests/unit/engine/w8-environmental-readiness.test.ts` | all W8 cases pass (weather wear, power outage, metered energy, storage/structure consequences) |
| `bun test tests/unit/asset-fixes-infrastructure.test.ts` | 6 pass / 1 fail — the 1 failure is pre-existing `F-03 asset NAV basis is written down from persisted condition` (`infrastructureAssetNavCents`), unrelated to this change; F-02 storm replay test passes |
| `bunx biome check <13 touched files>` | 0 errors (pre-existing warnings/info only) |

Observed pre-existing failures not caused by this work (not chased):
`asset-fixes-infrastructure` F-03, `enh-slice-14b` bearing strawberry block
nextTool, and `event-cycle-integration` expecting a `power_outage` incident for
a derecho (the existing event mapper emits `wind`).

### New regression coverage

`tests/unit/engine/weather-damage-to-panels-farmer.test.ts`:
1. Hail swath reaches the field energy installation, not fieldless yard structures.
2. Armed catalog events apply structural damage once on their active tick.
3. Fire burns one target structure without the generic storm double hit.
4. `get_extreme_outlook` resolves catalog aliases, reports the catalog rate, and rejects unknown ids (`UNKNOWN_ID` raw → `NOT_FOUND` envelope).
5. Storm-damaged structures are directly repairable and can be hardened.
6. `get_structure_status` filter, `get_field_status` energy block and observation `capacityFactor`.


