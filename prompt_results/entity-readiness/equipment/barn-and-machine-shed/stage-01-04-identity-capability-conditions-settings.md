# Stages 1-4: identity/acquisition, capability, conditions, settings

## Evidence matrix

| Stage | Tool/action & schema | Registration / availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state / invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 Identity | opening | always | n/a | seed | n/a | `barn` 2000 sq_ft/70/2.5M; `machine_shed` 3000 sq_ft/70/2M | status readout | NAV | `scenario.ts#STRUCTURES` (119-135) | source-verified |
| 1 Build | `build_structure` | structures domain (`structures.ts:307`) | `structures.ts` invoke | appends structure | n/a | `state.structures` | n/a | `structures` debit / `cash` credit | `infrastructure-assets.ts#STRUCTURE_BUILD_SPECS` (323-342), `#buildFixedStructure` (751) | source-verified |
| 2 Housing | `create_housing` | housing domain | `housing.ts` invoke (210-322) | adds `HousingState` | n/a | `housings` | `HOUSING_FULL` | none | `housing.ts` (225-249) | source-verified |
| 2 Herd move | `move_herd` | housing domain | `invokeMoveHerd` (339) | assigns herd; reduces capacity | n/a | `housingId` | `HOUSING_FULL`, `FENCE_DOWN` | none | `housing.ts` (374-399) | source-verified |
| 3 Conditions | storm/flood events | event driver | `applyStructureWeatherDamage` (1233) | condition -damage, resale write-down | event phase | `stormDamagePct`, `lastStormDamageDay` | `STRUCTURE_STORM_DAMAGE` | NAV via resale | `infrastructure-assets.ts` (1233-1365) | source-verified |
| 4 Settings | protection posture | infrastructure | `protectAssetsFromFlood` (1569) | stamps `floodProtected` | flood night | `floodProtectedThroughDay` | notice | 25000c | `infrastructure-assets.ts` (1569-1611) | source-verified |

## Trace notes

**Stage 1 - identity and acquisition (functional).** Both structures resolve as distinct
persisted rows with the published footprints, conditions and resale values
(`scenario.ts:119-135`). Construction prices from `STRUCTURE_BUILD_SPECS` (barn 2,000,000c /
40 h; machine shed 1,600,000c / 32 h) and posts one capital entry
(`infrastructure-assets.ts:323-342,751-802`). Duplicate ids are refused
(`infrastructure-assets.ts:762-764`).

**Stage 2 - capability and compatibility (functional with a caveat).** Caller-created
housing is capped by the barn's floor area: `floor(barn.capacity / 20)` head
(`housing.ts:225-249`, `HOUSING_SQ_FT_PER_HEAD = 20`, `infrastructure-assets.ts:140`). A
barn at or below the failure threshold returns `HOUSING_FULL` with `enablingTool:
'repair_structure'`. `move_herd` reduces usable capacity by 20 head per failed barn
(`housing.ts:379-399`, `FAILED_BARN_CAPACITY_LOSS_HEAD = 20`,
`infrastructure-assets.ts:1131`). The shed accepts implements for lay-up with a 200 sq_ft
footprint each (`SHED_SQ_FT_PER_IMPLEMENT = 200`, `infrastructure-assets.ts:148`).

**Stage 3 - best/worst conditions (partial).** `applyStructureWeatherDamage` lowers
condition and resale by up to 40% per event (`MAX_STORM_STRUCTURE_DAMAGE_PCT = 40`) and
records `stormDamagePct`, posting a notice (`infrastructure-assets.ts:1219-1365`). With no
explicit targets and no field id, it damages **every** structure on the farm for the event
(`infrastructure-assets.ts:1261-1273`) - a barn storm also writes down the grain bin, fence
and water system.

**Stage 4 - settings (partial).** Flood protection is a bounded stamp with a 25000c sandbag
price (`SANDBAGGING_COST_CENTS`, `infrastructure-assets.ts:157,1569`), and storm/flood caps
are engine-owned (40% / 15%) rather than caller-supplied.
