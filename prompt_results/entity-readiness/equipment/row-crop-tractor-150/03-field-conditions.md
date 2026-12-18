# Stage 3: Best and worst field conditions (trafficability, mud, frost, wear, fuel)

**Stage verdict: Fully functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | wear/weather constants and helpers exported from `machinery.ts` |
| Reachable | PASS | `workWeatherContext` derives water fraction/temperature from fields/weather |
| Executed | PASS | Night machinery pass applies wear/fuel/pauses from persisted field state |
| Effective | PASS | condition, resale, engine hours and fuel tank mutate; work orders pause |
| Observable and recoverable | PASS | `mudWorkHours`, `weatherWearDeltaPct`, FROZEN_GROUND/MACHINE_GROUNDED notices |
| Settled and durable | PASS | `withRecomputedResale` keeps condition/resale consistent; ledger fuel posting |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run |

## Trace

`weatherWearMultiplier` (`src/farmbench/engine/machinery.ts:179`) returns 2.5 for water fraction ≥ 0.85 (`MUD_WEAR_WATER_FRACTION:159`), 1.6 below 2 °C (`FROZEN_WORK_TEMPERATURE_C:161`), ×1.5 under `trafficOverride` (`FORCED_WORK_WEAR_MULTIPLIER:173`). `applyMachineWear` (`:265`) computes `wearPoints = min(5, hours × wearFactor × 0.1 × weatherMultiplier × (1+overloadUplift))` and writes condition/engine hours through `withRecomputedResale`. Cold-season `wearFactor = COLD_WEAR_MULTIPLIER (4)` in winter versus 0.5 warm (`src/farmbench/engine/machinery-system.ts:438-440`, constant `machinery.ts:167`). `terrainFuelUplift` (`:204`) and `machineFuelBurnL` (`:1552`) apply the matching 0.15 mud / 0.05 frost / 0.10 forced uplifts; 14 L/h comes from the catalog row via `fuelRateLPerHour` (machinery-system.ts:766).

`machineGrounded` (`:722`) and `GROUNDED_CONDITION = 40` (`:651`) stop work; `machineWorkRateFactor` returns 0 below 40 (`:375-382`). In `createMachinerySystem` (machinery-system.ts:258), a field that freezes after an order was created is paused (`frozenPaused`, `:278-304`), a machine crossing grounding mid-order pauses the order (`:335-343`, `:541-552`), and a forced untrafficable field is allowed but wear/fuel priced (`:287-294`). A `trafficOverride` order still takes the ×1.5 wear/×0.1 fuel uplift through `workWeatherContext`. Notices `FROZEN_GROUND`, `MACHINE_GROUNDED` are once-keyed with enabling tools (`:626-649`). Best case (dry, trafficable, within the 250 L tank radius) takes neutral wear multiplier and 14 L/h burn; worst cases are mud ×2.5, frozen ×1.6, forced ×1.5 combined. Evidence class: source-verified.

## Entity-specific checks

- Opening condition 55 is above grounding; sustained mud/frost wear can cross 40 and pause bound work.
- `get_machinery_status` publishes `mudWorkHours`, `weatherWearDeltaPct`, `coldStartRiskPct` and the fuel reserve for observation.
- `isTrafficable` frosts below 2 °C (weather.md#Work windows, soil seam) consistent with the wear predicate.

## Findings

- No stage-specific open finding. The cold-wear constant is `COLD_WEAR_MULTIPLIER` (prior RT1-02 resolved).

Back to the [pack index](README.md).
