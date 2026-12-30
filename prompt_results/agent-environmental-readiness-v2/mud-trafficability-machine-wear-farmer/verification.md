# Verification

Re-verification on 2026-12-28 against the current `src/` and `lat.md/` tree, plus a fixed-seed
dispatcher probe (`seed "1"`).

## Evidence classes

| Class | Used for |
|---|---|
| `runtime-probed` | Dispatcher calls and pure helpers in `probes/probe-mud-trafficability.seed1.ts` |
| `source-verified` | Reads of the named `src/` files |
| `doc-verified` | Reads of the named `lat.md/` files |
| `not-probed` | Claims asserted from source only (e.g. the 365-day season cost) |

## Runtime probe

Script: `probes/probe-mud-trafficability.seed1.ts`
Output: `probes/probe-mud-trafficability.seed1.out`

Entry points used: `createRun({seed:'1'})` → `createSession` → `invokeTool`
(`get_field_status`, `get_machinery_status`, `get_observation`, `manage_work_windows`,
`start_work_order`, `plant_field`, `configure_machine`, `activate_work_order`, `end_phase`),
plus the pure engine helpers `soilTrafficabilityReason`, `isTrafficable`,
`fieldWaterFilledPoreSpace`, `weatherWearMultiplier`, `terrainFuelUplift`, `applyMachineWear`,
`machineFuelBurnL`, `assessWorkWindow`, `workWindowOperationForOrder`, and
`runLensCounterfactual('mud-trafficability-machine-wear-farmer', '1')`.

Field used: `F-001`; machine: `row_crop_tractor_150` with `chisel_plow_12ft`; operator
`W-owner`. No live model provider was called.

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/farmbench` |
|---|---|---|---|---|
| `src/farmbench/engine/soil.ts#soilTrafficabilityReason` | yes | yes | yes | 20 |
| `src/farmbench/engine/soil.ts#isTrafficable` | yes | yes | yes | 12 |
| `src/farmbench/engine/soil.ts#fieldWaterFilledPoreSpace` | yes | yes | yes | 6 |
| `src/farmbench/engine/soil.ts#TRAFFICABILITY_MAX_WFPS` | yes | yes | yes | 4 |
| `src/farmbench/engine/machinery.ts#applyMachineWear` | yes | yes | yes | 10 |
| `src/farmbench/engine/machinery.ts#machineFuelBurnL` | yes | yes | yes | 6 |
| `src/farmbench/engine/machinery.ts#weatherWearMultiplier` | yes | yes | yes | 6 |
| `src/farmbench/engine/machinery.ts#terrainFuelUplift` | yes | yes | yes | 8 |
| `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` | yes | yes | yes | 7 |
| `src/farmbench/engine/machinery.ts#MUD_WEAR_WATER_FRACTION` | yes | yes | no (module const) | 3 |
| `src/farmbench/engine/machinery-system.ts#workWeatherContext` | yes | yes | no (module fn) | 3 |
| `src/farmbench/engine/scheduler/index.ts#runScheduler` | yes | yes | yes | 6 |
| `src/farmbench/engine/work-windows.ts#assessWorkWindow` | yes | yes | yes | 15 |
| `src/farmbench/engine/work-windows.ts#workWindowOperationForOrder` | yes | yes | yes | 2 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 16 |
| `src/farmbench/engine/observe-views.ts#projectFieldBlocks` | yes | yes | no (module fn) | 2 |
| `src/farmbench/engine/soil.ts#coverFractionForField` | yes | yes | yes | 7 |
| `src/farmbench/runner/lifecycle-drivers-environmental.ts#fieldLens` | yes | yes | no (module fn) | 4 |

## Source files cited

- `src/farmbench/engine/soil.ts`
- `src/farmbench/engine/machinery.ts`
- `src/farmbench/engine/machinery-system.ts`
- `src/farmbench/engine/work-windows.ts`
- `src/farmbench/engine/scheduler/index.ts`
- `src/farmbench/engine/scheduler/carry-over.ts`
- `src/farmbench/engine/agronomy.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/observe-views.ts`
- `src/farmbench/tools/registry/work-windows.ts`
- `src/farmbench/tools/work-window-gates.ts`
- `src/farmbench/tools/registry-work-orders.ts`
- `src/farmbench/tools/registry-work-order-planting.ts`
- `src/farmbench/tools/registry/machinery.ts`
- `src/farmbench/tools/registry/observability.ts`
- `src/farmbench/tools/tool-codes.ts`
- `src/farmbench/runner/lifecycle-drivers-environmental.ts`
- `src/farmbench/runner/scenario-library.ts`

All present in the current tree.

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/crops.md` (`Soil`, `Crop development`) | yes |
| `lat.md/machinery-labor.md` (`Machinery wear`, `Fuel and logistics`) | yes |
| `lat.md/season-workflows.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/weather.md` (`Work windows`) | yes |
| `lat.md/scheduler.md` | yes |

## Summary

- Anchors checked: 18
- Missing anchors: 0
- Zero-caller anchors: 0
- lat.md references unresolved: 0
- Runtime probe executed: yes (seed 1)
- Full 365-day season simulation: **not run** (≈10 s/simulated day; the 1-day lens was run and
  reported as a finding, F-03)
- Tests run: none (the probe script is the runtime evidence; existing unit tests were not
  re-run for this pass)

## Implementation verification (2026-12-30)

Targeted checks for the remediation (no full suite, no golden/reference regeneration):

| Command | Result |
|---|---|
| `bun test tests/unit/engine/w8-environmental-readiness.test.ts` | **17 pass, 0 fail** — includes 8 new regression tests covering F-01, F-02, F-03, F-04, F-05, F-06, F-08, F-09 and F-10. |
| `bun test tests/unit/engine/enh-slice-06.test.ts` | **13 pass, 0 fail** — wet compaction and live-soil order gates. |
| `bun test tests/unit/r91-agent2-projections.test.ts` | **3 pass, 0 fail** — field work-wear projection and work-window reasons. |
| `bunx biome check <touched src/test files>` | **0 errors** (warnings only). |

New regression tests in `tests/unit/engine/w8-environmental-readiness.test.ts` →
`describe('mud-trafficability readiness regressions')`:

- `frozen and saturated till bookings are registered domain rejections` (F-01)
- `spray work window honours trafficability` (F-02)
- `mud wear shares the trafficability PAW basis and wet compaction is reachable` (F-04/F-05)
- `mud raises breakdown probability and tillage implement breakage` (F-06)
- `fieldWorkable prefers live soil and respects flood` (F-08)
- `get_field_status publishes pre-work wear and thresholds; machinery status publishes points` (F-05/F-10)
- `mud-trafficability lens is flagged as an opening-state proxy` (F-03)
- `forcing frozen work can swap a full summer tank for winter grade` (F-09)

Pre-existing failures observed in `tests/unit/w4-workorders.test.ts` (3 tests: `FROST_RISK`
frost-gate expectation and variable-rate lime `UNSUPPORTED_PRODUCT`) were not caused by this
change and were not chased, per scope.

### Runtime spot-checks (seed 1, public dispatcher)

- `start_work_order { operation: 'till', fieldId: 'F-001' }` on frozen soil and on saturated
  soil (`waterMm 200`) → `{ ok: false, code: 'TRAFFICABILITY', data: { fieldId, day, restartDelayHours: 0, enablingTool: 'install_tile' } }`;
  `isDomainRejectionCode('TRAFFICABILITY') === true`.
- `manage_work_windows { action: 'read', fieldId: 'F-001' }` on frozen soil → spray, harvest
  and outdoor all `closed` / `TRAFFICABILITY`.
- `get_field_status` opening row now includes `trafficabilityMaxWfps: 0.5`,
  `trafficabilityMaxWaterFraction: 0.85`, `daysToTrafficable`, `workWindow`,
  `workWearMultiplier: 1`, `terrainFuelUpliftPct: 0`, `mudRisk: 'firm'`.
- `get_machinery_status` publishes `weatherWearDeltaPoints` (with legacy
  `weatherWearDeltaPct` alias).
- Frozen forced `activate_work_order` with summer diesel → `COLD_START_REFUSED` with
  `enablingTool: refuel` and `operationalHint: '... refuel { grade: "winter", drainFirst: true }'`;
  `refuel { source: 'pump', grade: 'winter', drainFirst: true, litres: 120 }` → `OK` with
  `winterDiesel: true`, then activation → `OK`.
