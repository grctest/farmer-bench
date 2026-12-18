# Stage 2 - Planting into a rain-prone window

Design basis: `lat.md/crops.md#Planting timing and weather losses`,
`lat.md/spatial-realism.md#Field zones`, `lat.md/tool-domains.md#Work-order tools`.

## What works (source-verified)

- `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES` fixes per-crop optimum
  days and early/late yield slopes; `#CALIBRATED_PLANTING_WINDOWS` and
  `#calibratedPlantingCropForCrop` supply the calibrated windows, and
  `#calibratedPlantingSoilTempGate` (lines 421-434) is a boolean gate against
  `minSoilTempC`. The gate throws on an unknown crop or a non-finite temperature.
- `src/farmbench/tools/work-order-planning.ts#plantingWindowsForCrop` converts
  the window to run days; `#plantingWindowDeadlines` emits `planting_window`
  deadlines with `enablingTool: 'plant_field'`.
- `plant_field` (`src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`)
  validates the crop, variety, seed population floor (new shared
  `seedPopulationOutcome`, which refuses < 20% of target on both the whole-field
  and zoned paths), seed inventory, planter setup, residual-herbicide wait and
  frost gates, then books the order. Machine and operator are bound on activation
  (`src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder`).
  In the uncommitted remediation it also applies `plantingRotationQuality` to the
  booked `seedQuality` on both paths.
- The opening field carries two realism zones
  (`src/farmbench/engine/scenario.ts`, lines 729-750), so a whole-field
  `plant_field` call is routed to `createZonedPlantingWorkOrder`
  (`registry-work-order-planting.ts`, lines 826-840). Zoned planting derives
  population from seed units and booked acres, applies catalog final-stand share
  and soil-class ceiling in `plantZone`, and validates each zone.
- Cold seedbeds are reported and reduce predicted germination; planting is
  rejected only when predicted seed quality is zero
  (`COLD_SEEDBED_ZERO_YIELD`), matching `lat.md/crops.md` line 96.

## Gaps for an agent

- The soil-temperature gate is advisory on both paths: the zoned path only turns
  `calibratedPlantingSoilTempGate` into a `cold_seedbed` warning
  (`crop-zones.ts` lines 363-373), and the whole-field path uses
  `plantingSeedbedAssessment` rather than the calibrated gate. That is what the
  doc says, but it means a frozen-cold seedbed is a warning, not a refusal.
- The gate and crust risk are not joined: a field can pass the 10 C gate and be
  one rain event from 20-35% emergence loss. No planting warning prices the 48 h
  rain total or the crust curve.
- `targetPopulationPerAcre` is read on the whole-field path
  (registry-work-order-planting.ts lines 1013-1059, 1407-1410) but the zoned path
  never forwards it to `planPlantFanout`/`plantZone` and never echoes it as
  ignored (see M8). `planPlantFanout` (`zone-fanout.ts` lines 174-243) and
  `plantZone` (`crop-zones.ts` lines 558-560) both support the value, so this is
  an unwired argument, not an unsupported one. Zone stands therefore usually
  have no target population at all, and canola's target stamp from
  `crop-completion.ts` (lines 1045-1050, 1134-1138) is lost on the zoned path.
- On an already-planted zoned field the occupancy check is absent: the zoned
  path books all scope zones when none are plantable
  (registry-work-order-planting.ts line 1975), posts seed, and then the per-zone
  commit skips the occupied zones (see H2).

## Verdict

Planting is **exposed and reachable**, and the population floor is now shared
across paths, but the default path is zoned and the crust/occupancy joins are
missing. Functional with caveats.
