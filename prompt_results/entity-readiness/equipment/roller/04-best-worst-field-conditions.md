# 04 — Best and worst field conditions

**Verdict: Fully functional (source-verified)**

## Evidence matrix

| # | Check | Source symbol | Evidence class | Result |
|---|---|---|---|---|
| 1 | Mud wear ×2.5 | `weatherWearMultiplier` (`MUD_WEAR_WATER_FRACTION = 0.85`, `MUD_WEAR_MULTIPLIER = 2.5`) | source-verified | PASS |
| 2 | Frozen-ground wear ×1.6 | `weatherWearMultiplier` (`FROZEN_WORK_TEMPERATURE_C = 2`, `FROZEN_WEAR_MULTIPLIER = 1.6`) | source-verified | PASS |
| 3 | Forced-through-traffic gate ×1.5 | `weatherWearMultiplier` `trafficOverride` → `FORCED_WORK_WEAR_MULTIPLIER = 1.5` | source-verified | PASS — also `terrainFuelUplift` adds `FORCED_WORK_FUEL_UPLIFT = 0.1` |
| 4 | Cold-season wear factor 4 vs 0.5 | `applyMachineWear` caller in `createMachinerySystem` (`COLD_WEAR_MULTIPLIER = 4`, else `0.5`) | source-verified | PASS |
| 5 | Soil condition read from persisted state | `workWeatherContext` (soil `waterMm`/`fieldCapacityMm`, `temperatureC`, `soilTrafficabilityReason`) | source-verified | PASS — never a caller label |
| 6 | Trafficability visible before scheduling | `soilTrafficabilityReason` / `isTrafficable` (`engine/soil.ts`), `get_field_status` (`trafficabilityReason`, `trafficable`) | source-verified | PASS — `get_field_status` is phase `*` |
| 7 | Condition scalars read from persisted condition | `machineWorkRateFactor` (1 ≥70, 0.8–0.9 in 40–69, 0 below 40) and `machineGrounded` (<40) | source-verified | PASS — live callers in `scheduler/index.ts` (`machineWorkRateFactor`) and `machine-capability.ts`/`machinery-system.ts` (`machineGrounded`) |
| 8 | Wet ground penalised in the agronomic leg | `applyFieldOperationCompletion` roll branch `tooWet = field.soil.saturation > 0.85` | source-verified | PASS (unzoned) — wet pass applies the 0.97 yield potential multiplier and a crust-penalty; see ROLLER-01 for the zoned path |
| 9 | Poor conditions disclosed | `MULCH_POOR_CONDITION` sibling; roll emits `ROLL_PRE_PLANT` / `ROLL_WINDOW_CLOSED`; `mudWorkHours` alert (`observe-alerts.ts`) | source-verified | PASS (with ROLLER-03 wording caveat) |
| 10 | Best condition is fit, in-window, trafficable | roll branch `earnsBonus = inWindow && !tooWet && rollLegAvailable` | source-verified | PASS (unzoned) — +2.5% yield potential, crust loss reduced, emerged plants recovered |

## Trace

- **Public tools / actions / schemas.** `get_field_status` (domain `observe`, phase `*`, generated
  schema); `start_work_order` accepts `trafficOverride`; `get_machinery_status` reports
  `mudWorkHours`, `weatherWearDeltaPct`.
- **Registration and availability predicate.** `observe`/`scheduler` domains; phase `*` and `M/A/E`;
  no state predicate.
- **Handlers.** `get_field_status` (`src/farmbench/tools/registry/observability.ts`),
  `createOperationWorkOrder` (`trafficOverride`), machinery `get_machinery_status`.
- **Engine mutation.** `workWeatherContext` (machinery-system) builds the wear context;
  `applyMachineWear` writes `condition`, `engineHours`, `mudWorkHours`, `weatherWearDeltaPct`.
- **Scheduler / Night caller.** `machinery-system.ts` per-tick fleet pass (every phase) and the
  Night wear settlement; `createSchedulerSystem` multiplies productive hours by
  `machineWorkRateFactor`.
- **Persisted state and invariants.** `field.soil` (water, field capacity, temperature,
  saturation), `field.trafficable`, `machine.condition`, `machine.mudWorkHours`.
- **Observation / alert.** `get_field_status` publishes `trafficable`, `trafficabilityReason`; the
  field status payload also carries the crust loss fields; `mudWorkHours >= 2` raises an alert.
- **Ledger / NAV settlement.** No ledger entry on read; the wear applies condition loss which
  reduces `resaleValueCents` (NAV) through `withRecomputedResale`, and the work-order fuel leg
  charges terrain uplift (see 06).
- **Exact source symbols.** `src/farmbench/engine/machinery.ts#weatherWearMultiplier`,
  `src/farmbench/engine/machinery.ts#terrainFuelUplift`,
  `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER`,
  `src/farmbench/engine/machinery.ts#machineWorkRateFactor`,
  `src/farmbench/engine/machinery.ts#machineGrounded`,
  `src/farmbench/engine/machinery-system.ts#workWeatherContext`,
  `src/farmbench/engine/soil.ts#isTrafficable`,
  `src/farmbench/engine/soil.ts#soilTrafficabilityReason`.
- **Evidence class:** `source-verified`.

## Findings raised

- **ROLLER-03 (Low)** — `mudWorkHours` also counts frozen-ground and forced-work hours because
  `applyMachineWear` adds `hours` whenever `weatherMultiplier > 1`. The field name and the
  "mud-work hour(s)" alert overstate mud work. See `findings-and-fixes.md`.
