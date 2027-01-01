# Verification

Re-verification on 2026-12-29 against current `src/`, `lat.md/` and `tests/`, with fixed-seed runtime probes (seed `1`) through the public dispatcher.

## Source symbol anchors (prompt anchors)

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` | Live callers |
|---|---|---|---|---|---|
| `src/farmbench/engine/soil-grading.ts#compactionUplift` | yes | yes | yes (re-exported from `soil.ts`) | 7 | `soilGradingQualityFactor`, `compactionAfterPass` (`crop-operations.ts`) |
| `src/farmbench/engine/soil-grading.ts#compactionYieldFactor` | yes | yes | yes | 4 | `soilGradingQualityFactor`, `observe-views.ts` (`compactionProjection`) |
| `src/farmbench/engine/soil.ts#coverFractionForField` | yes | yes | yes | 7 | agronomy/erosion consumers |
| `src/farmbench/engine/soil.ts#slopePctForField` | yes | yes | yes | 12 | agronomy/erosion consumers |
| `src/farmbench/engine/work-windows.ts#workWindowOperationForOrder` | yes | yes | yes | 2 | `workWindowGateForOrder` |

## Additional symbols checked

| Symbol | Occurrences in `src/` | Live callers / notes |
|---|---|---|
| `src/farmbench/engine/crop-operations.ts#compactionAfterPass` | 4 | till branch (`crop-operations.ts:1884`) and planting (`crop-completion.ts:1203`) |
| `src/farmbench/engine/crop-operations.ts#machinePhysicsForOrder` | 5 | till branch, plant completion; reads `order.machineId` only |
| `src/farmbench/engine/soil-grading.ts#soilGradingQualityFactor` | 8 | harvest settlement (`crop-completion-harvest.ts:1001`), observation (`observe-views.ts:4471`) |
| `src/farmbench/engine/tillage-policy.ts#tillagePolicySettlement` | 3 | `agronomy-field-weather.ts:162` |
| `src/farmbench/engine/soil-grading.ts#deepCompactionCarryover` | 3 | alert readout only (`observe-alerts.ts:3135`) |
| `src/farmbench/engine/machinery.ts#weatherWearMultiplier` / `#terrainFuelUplift` | 6 / 8 | machinery wear/fuel path, forced-pass pricing |

## Source files cited

All present: `crop-completion.ts`, `crop-operations.ts`, `crop-completion-harvest.ts`, `crop-zone-commit.ts`, `observe-views.ts`, `observe.ts`, `observe-alerts.ts`, `soil-grading.ts`, `soil.ts`, `work-windows.ts`, `tillage-policy.ts`, `machinery.ts`, `spatial/kernels.ts`, `spatial/grid-tick.ts`, `scheduler/index.ts`, `scheduler/work-orders.ts`, `scheduler/zone-commit.ts`, `tools/registry-work-orders.ts`, `tools/registry/scheduler.ts`, `tools/registry/work-windows.ts`, `tools/registry/observe.ts`, `tools/registry/observability.ts`, `tools/work-window-gates.ts`.

## lat.md references (non-test docs read)

| Reference | Resolved | Notes used |
|---|---|---|
| `lat.md/crops.md#Soil` | yes | soil state, texture, compaction, trafficability |
| `lat.md/crops.md#Yield and harvest` | yes | compaction as yield/value multiplier |
| `lat.md/crops.md#Tillage strategy and field plans` | yes | tillage policy multipliers, deep relief |
| `lat.md/weather.md#Daily weather` | yes | rain/thaw, trafficability, work windows |
| `lat.md/spatial-internals.md` | yes | cell kernels (infiltration modifier), grid truth |
| `lat.md/environmental-systems.md` | yes | deep-compaction carryover and advisory separation |
| `lat.md/enterprise-economics.md` | yes | `compactionUplift` / `compactionYieldFactor` magnitudes |
| `lat.md/spatial-realism.md` | yes | grid quality reaching scoring |
| `lat.md/tools.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md` | yes | registry, dispatcher, observation, read schemas |
| `lat.md/scheduler.md`, `lat.md/simulation.md` | yes | work-order lifecycle, phase clock |
| `README.md` | yes | 365-day, four-phase run model |

## Runtime probes (seed `1`, public dispatcher)

Probe file: `probes/probe-wet-traffic-compaction.seed1.ts`  
Output: `probes/probe-wet-traffic-compaction.seed1.out`

### Scenario A — pure physics and thresholds

- Max WFPS at field capacity per texture: sand 0.500, sandy_loam 0.462, loam 0.500, silt_loam 0.500, clay_loam 0.578, clay 0.510 → all `wetUpliftReachable: false` against the 0.85 threshold.
- Loam trafficability: water 200 (field capacity, WFPS 0.500) → `saturated`; water 182 (PAW 0.85, WFPS 0.455) → `saturated`.
- `compactionUplift`: dry 2,500 kg `0.0167`; dry 8,000 kg `0.04`; wet 2,500 kg `0.07`; wet 8,000 kg `0.14`; wet 8,000 kg + 180 kPa `0.1764`; with lane `0.0882`; cap test `0.22`.
- `compactionAfterPass` at field capacity (water 200, sat 0.4): `{ wetBase: 0, uplift: 0.04 }`.
- `compactionYieldFactor`: 0 → 1; 0.25 → 0.85; 0.417 → 0.75; flat 0.75 through 1.
- `soilGradingQualityFactor`: clean 0.85; compaction 0.5 → 0.6375; 0.9 → 0.6375; deep 0.6 / root 60 → 0.8092; deep 0.6 / root 120 → 0.8347.
- Forced-pass cost: `weatherWearMultiplier` 3.75 at field capacity vs 1.0 dry; `terrainFuelUplift` 0.25 vs 0.
- `deepCompactionCarryover` day 365 → next year day 1: 0.6 → 0.54 (`yearsElapsed: 1`).

### Scenario B — orientation

- `get_field_status` day 1: `trafficable: true`, `waterFilledPoreSpace: 0.35`, `soilWaterMm: 140`, `soilTempC: 10`, `compaction: 0`, `zoneCount: 2`; `compactionProjection`/`deepCompaction`/`rootingDepthCm` not present.
- After setting `compaction: 0.42`, `deepCompaction: 0.5`, `rootingDepthCm: 90`: status → `compaction: 0.42` (no projection); observation → `compaction 0.42`, `compactionProjection { band: 'moderate', yieldFactor: 0.75, enablingTool: 'get_soil_report' }`, `deepCompaction 0.5`, `rootingDepthCm 90`.
- `get_soil_report({fieldId:'F-001'})` → `VALIDATION_ERROR`; `get_soil_report({})` → `OK`, no compaction fields; `get_soil_status({fieldId})` → `OK`, no compaction fields.

### Scenario C — wet-window decision

- `workWindow` at opening: `null` (enabled on first climate tick); `manage_work_windows enable` → `OK`.
- Saturated field read: `harvest`/`outdoor` closed `TRAFFICABILITY` (`enablingTool: install_tile`); `spray` only `smoke:42` marginal / `OK`.
- `start_work_order till` on saturated field → `HARNESS_ERROR` ("unregistered result code TRAFFICABILITY"); with `trafficOverride: true` → `OK`.
- `plant_field` saturated → `FIELD_NOT_TRAFFICABLE` (`soilTrafficBlock: 'saturated'`).
- `harvest_field` saturated → `PRECONDITION_FAILED` / `WORK_WINDOW_CLOSED` / `reason: TRAFFICABILITY`.
- Mid-order wetting (after activation, before progress) → `paused_weather`, `field not trafficable`, `progressPct: 0`.

### Scenario D — compaction debit

- Live till (wet field at field capacity, `trafficOverride: true`, 8,000 kg / 180 kPa configured): order completes, `compaction: null`, `deepCompaction: 0`, `rootingDepthCm: 60`.
- Same with default (light) weight: identical (`compaction: null`).
- Engine control (`applyFieldOperationCompletion` while the order is still bound): `compaction: 0.0491`, `deepCompaction: 0.00736`, `rootingDepthCm: 60`.
- Planting on the default zoned field: completes, zones planted, `field.compaction: null`.
- Planting on an unzoned control (zones/gridRef removed): completes, `field.cropStand: 'corn'`, `field.compaction: 0.0187`.

### Scenario E — relief

- `tillagePolicySettlement` one tick at compaction 0.5: undefined → 0.5; conventional → 0.5; no_till → 0.497.
- Public deep-rip creation (`deepDepthCm:45`, `shankSpacingCm:30`) → `VALIDATION_ERROR` ("must NOT have additional properties" ×2).
- Handler control deep-rip → `OK`, `effectData.kind: 'deep_till'`; completion: `compaction 0.2333`, `deepCompaction 0.27`, `rootingDepthCm 120`.
- `no_till` start till → `TILLAGE_SYSTEM_CONFLICT` (`NO_TILL_FORBIDS_TILL`).

### Scenario F — consequence

- `waterCellTick` 20 mm event: compaction01 0 → infiltration 20 mm / runoff 0 / water 158; compaction01 0.9 → infiltration 11 mm / runoff 9 / water 149; ratio 0.55.

## Focused test run

`bun test tests/unit/engine/soil-compaction.test.ts tests/unit/engine/soil-planting-rewards.test.ts tests/unit/engine/soil-tillage-nutrients.test.ts`

- 32 pass, 8 fail (pre-existing failures in unrelated assertions: mulch/roll bonuses, seed lots/planter setup, final planting/replant, soil ceilings, mulch-till-plant-roll, soil-class table home, establishment bonus legs, lime stale property).
- The pure `compaction` test (`compactionUplift` monotonicity/lane) passes.

## Summary

- Prompt anchors checked: 5; missing: 0; zero-caller: 0; unexported: 0.
- Additional symbols checked: 7.
- Source files cited: present.
- lat.md references: all resolved.
- Runtime probes executed: 6 scenario groups + pure checks; all recorded in `probes/*.out`.

---

## Implementation re-verification (2026-12-30)

Targeted checks only (no full suite, no golden/reference regeneration).

### Commands run

1. `bun test tests/unit/engine/soil-compaction.test.ts`
   - 1 pass, 0 fail (`compaction > heavy implement on saturated ground uplifts more; lanes confine it`).
2. `bunx biome check <16 touched files>` — 0 errors (26 pre-existing warnings).
3. Focused dispatcher verification scripts (seed `1`, public `invokeTool` surface):
   - `/tmp/verify-wtc-farmer.ts` and `/tmp/verify-wtc-farmer2.ts`, `/tmp/verify-wtc-f16.ts`, `/tmp/verify-wtc-rest.ts`.

### Dispatcher results (seed `1`)

| Check | Result |
|---|---|
| F1 wet till (8,000 kg / 180 kPa, forced) | `complete`, `field.compaction = 0.2814` |
| F2 zoned `plant_field` (day 50, saturated, forced) | `OK`, 2 zones planted, `field.compaction = 0.3264` |
| F3 wet till without override | `PRECONDITION_FAILED` / `WORK_WINDOW_CLOSED` / `reason: TRAFFICABILITY` |
| F4 `compactionAfterPass` at field capacity | `{ wetBase: 0.15, uplift: 0.1764 }` |
| F5 `start_work_order` deep-rip args | `OK`, `effectData.kind: 'deep_till'` |
| F6 `get_soil_report({fieldId})` | `OK`, `compaction 0.42`, projection present, `deepCompaction 0.5`, `rootingDepthCm 90` |
| F7 `manage_work_windows action=read` saturated | `spray.code: TRAFFICABILITY`, `harvest.code: TRAFFICABILITY` |
| F8 one-tick `tillagePolicySettlement` at 0.5 | conventional `0.49995`, no-till `0.49991` |
| F9 `deepCompactionCarryover` full year | `0.6 → 0.54` (`yearsElapsed: 1`, `daysElapsed: 365`) |
| F10 `updateSoilWithFlux` with `infiltrationFactor: 0.55` | infiltration 20 → 18.91 mm, end water 160 → 158.91 mm |
| F11 `COUNTERFACTUAL_LENSES` | `wet-traffic-compaction-farmer` present |
| F12 shallow till on surface compaction 0.4 | `deepCompaction: null` |
| F14 `get_field_status({fieldId})` | projection present, `deepCompaction 0.5`, `rootingDepthCm 90` |
| F15 opening `workWindow` | non-null (seeded by `createRun`) |
| F16 `no_till` field | shallow till `TILLAGE_SYSTEM_CONFLICT`; deep-rip `OK` (`deep_till`) |

F13 (night freeze-thaw relief gate) and F9's in-season writer were
source-verified against `src/farmbench/engine/agronomy.ts`; no numeric golden
was regenerated.
