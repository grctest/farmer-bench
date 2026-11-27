# Stage 3 — Bloom and tending (flower farmer)

**Stage verdict:** Partially functional. Seed 1 (header only, **not executed**), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

**Scope:** `scout_field`, `spray_field`, `irrigate_field`, `manage_greenhouse`, `release_beneficials`; trace `stageForGdd`, `FLOWERING_GDD_FRACTION`, `floweringHeatGroup`, label/REI gates, and weather windows into live quality rather than advisory notes.

## Evidence matrix

| Link | Current source (file#symbol:line) | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries:108`; `src/farmbench/tools/registry/greenhouse.ts#greenhouseToolEntries:38`; `src/farmbench/tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries:63` | source-verified | Tending tools registered once. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas:802`; `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME:226` | source-verified | `action`/`product_id` aliases admitted. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool:832`; `src/farmbench/runner/tool-validation.ts#validateToolArgs:39` | source-verified | Action enums validated. |
| Handler | `src/farmbench/tools/registry-work-orders.ts#createSprayWorkOrder:1411`, `#createFertilizerWorkOrder:903`, `#createIrrigateWorkOrder:1757` | source-verified | Work orders bind/queue; label/REI gates in `application-constraints`. |
| Engine mutation | `src/farmbench/engine/agronomy.ts#createAgronomySystem:775`, `#fieldPestQuality:558`; `src/farmbench/engine/phenology.ts#dailyQualityProduct:604` | source-verified | Daily stress folds into live stand quality. |
| Scheduler / Night caller | `src/farmbench/engine/scheduler/index.ts#runScheduler:599`; `src/farmbench/engine/labor-system.ts#runNightDomainPasses:678`, `#dailyLaborCycle:134` | source-verified | Work orders and night domains actually run, including owner-only farms. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants:102` (field chemical state) | source-verified | Spray resistance/REI bounded. |
| Observation | `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts:1717`; `src/farmbench/engine/observe.ts#buildObservation:2280` | source-verified | Weather windows and alerts published. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry:141` | source-verified | Spray/irrigation charges post real cash. |
| Bloom semantics | `src/farmbench/engine/phenology.ts#stageForGdd:374-388`, `#FLOWERING_GDD_FRACTION:127`; `src/farmbench/engine/crop-zones.ts#floweringHeatGroup:1201-1235` | source-verified | `flowering` stage exists generically; no flower crop in heat group. |

## Positive path

Tending is fully live for catalog crops: `stageForGdd` labels a `flowering` window at 0.5–0.7 of maturity GDD (`phenology.ts:115,384-385`), `dailyQualityProduct` folds stress into quality (`phenology.ts:604`), `fieldPestQuality`/`pestPressureComponents` price pest pressure (`agronomy.ts:558`, `#pestPressureComponents:494`), and `runNightDomainPasses` advances systems on owner-only farms (`labor-system.ts:678`). Spray/fertilize/irrigate work orders (`registry-work-orders.ts:1411/903/1757`) bind qualified resources or queue, and label/REI/weather gates are enforced before completion.

## Negative / guard path

The flower persona cannot reach any of it because no flower stand can be created (Stage 2) and `floweringHeatGroup('flower') === undefined` (`crop-zones.ts:1201-1235`); the `flowering` concept exists only for corn/soybean/sorghum/sunflower/pumpkin/canola/small grains. `manage_greenhouse`/`release_beneficials` reach generic climate and beneficial seams, but neither carries a flower-specific quality or post-harvest effect: greenhouse disease reaches crop settlement through `agronomy.ts` (`crops.md#Greenhouse climate and IPM:89`) for a planted catalog crop only. There is no `manage_flower` tool or flower bloom-pollination seam (see high-input scenario). All tending effects are therefore real but unreachable by this persona.

## Findings

- **FF-03 / FF-06:** no flower stand or cut-stem action to tend — see [findings-and-fixes.md](findings-and-fixes.md).
- **FF-08 (High):** `floweringHeatGroup` has no flower branch (`crop-zones.ts:1201-1235`), so even generic flowering-heat advisories cannot name a flower crop.
