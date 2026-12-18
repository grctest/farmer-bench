# Stage 3 — Best and worst field conditions (trafficability, mud, frost, wear, fuel)

**Stage verdict: Fully functional.** Best (dry, trafficable, low wind, current calibration) and worst (mud ≥0.85 water fraction ×2.5, frozen <2 °C ×1.6, forced untrafficable ×1.5, high wind drift) conditions are all applied by live callers to persisted wear, fuel and gating.

## Evidence matrix

| Check | Source symbol | Finding / evidence class |
|---|---|---|
| Wear formula | `engine/machinery.ts#applyMachineWear` (#265): `wearPoints = min(5, hours × wearFactor × 0.1 × weatherWearMultiplier × (1+overloadUplift))`; overload uplift is 0 for a sprayer (no loader load) | Confirmed — `source-verified` |
| Weather multiplier | `machinery.ts#weatherWearMultiplier` (#179): `MUD_WEAR_MULTIPLIER=2.5` at water fraction ≥ `MUD_WEAR_WATER_FRACTION=0.85` (#159), `FROZEN_WEAR_MULTIPLIER=1.6` below `FROZEN_WORK_TEMPERATURE_C=2` (#161), `FORCED_WORK_WEAR_MULTIPLIER=1.5` with `trafficOverride` (#173) | Confirmed — `source-verified` |
| Cold-season wear | `machinery.ts#COLD_WEAR_MULTIPLIER=4` (#167) used in `machinery-system.ts:439` `(freezing ? 4 : 0.5) × (1+fuelQualityUplift)`, fed into `applyMachineWear` at #497/#518 | Confirmed — `source-verified` |
| Grounding | `machinery.ts#machineGrounded` (#722) / `GROUNDED_CONDITION=40` (#651); `machineWorkRateFactor` returns 0 below threshold; `machine-capability.ts:185-196` refuses binding with `repair_machine` hint; `machinery-system.ts:331-...` mid-order grounding pauses work | Confirmed — `source-verified` |
| Fuel burn | `machinery.ts#machineFuelBurnL` (#1552) computes `round(hours × rate × (1+calibration+terrain+quality uplift) ×100)/100`; sprayer catalog rate 12 L/h; `machinery-system.ts#createMachinerySystem.run` debits via `fuelBurnAgainstReserve` (#413–419, #922) | Confirmed — `source-verified` |
| Terrain fuel uplift | `machinery.ts#terrainFuelUplift` (#205): mud +0.15, frozen +0.05, forced +0.10 | Confirmed — `source-verified` |
| Trafficability gate | `weather.md` documents `soil.ts#isTrafficable` (frozen <2 °C or ~95% field capacity); `engine/work-windows.ts#assessWorkWindow` emits `TRAFFICABILITY` with enabling tool `manage_work_windows`/`install_tile`; `tools/registry/field-work.ts#fieldWorkToolEntries` refuses with `WORK_WINDOW_CLOSED` | Confirmed — `source-verified` |
| Wind / drift | `application-constraints.ts#DRIFT_MIN_WIND_MPH=5` (#18), `#driftOffTarget` (#461), `#complaintLikely` (#469); `weather.ts#driftSetbackDistanceM` widens buffer by `max(0,windMs−5)*6` m; `community.ts#sprayDriftDecision` holds high risk | Confirmed — `source-verified` |
| Breakdown hazard under neglect/cold | `machinery.ts#breakdownHazard` (#301) is `min(.25, .01+.15×((100−condition)/100)×min(1,hours/10))`; `machineBreakdownProbability` (#317) caps uplifted total at 0.6 | Confirmed — `source-verified` |

## Complete trace

- **Public tool / schema.** No condition-specific sprayer tool; conditions are consumed by `spray_field` creation/activation and the machinery Night pass. `trafficOverride` is an order effect field that the work-order tool can stamp (`scheduler.md#Work orders`).
- **Registration / availability.** Governing helpers are engine-internal pure functions; the gating tools (`spray_field`, `manage_work_windows`, `refuel`) are registered once.
- **Handler → engine mutation.** `createSprayWorkOrder`/`activateOperationWorkOrder` compute the capability verdict; `machinery-system.ts#createMachinerySystem.run` resolves the operating order for each machine, computes burn, wear, breakdown and fuel draw, and stamps `mudWorkHours`, `weatherWearDeltaPct`, `appliedWearMultiplier`, `outOfService`, `readyTick`.
- **Scheduler / Night caller.** `createMachinerySystem` is assembled by `engine/systems.ts#createStandardSystems` and run in canonical tick order; `createSchedulerSystem` posts fuel cost from `dieselQuoteCentsPerL` and gates completion.
- **Persisted state / invariants.** `machine.condition`, `engineHours`, `mudWorkHours`, `weatherWearDeltaPct`, `fuelTankL`, `coldStartRiskPct`, `appliedWearMultiplier`; `state/invariants.ts` non-negative sweeps and `assertFieldChemicalState` bound chemical pressures (#1568, #214).
- **Observation / alert.** `get_machinery_status` publishes `grounded`, `fuelTankL`, `fuelReserveL`, `usableFuelL`, `coldStartRiskPct`, `mudWorkHours`; `WORK_WINDOW_CLOSED`, `FUEL_RESERVE_LOW`, `MACHINE_COLD_EXPOSURE` notices carry enabling tools.
- **Ledger / NAV settlement.** `withRecomputedResale` re-prices the machine on every condition write; scheduler/ledger posts fuel and wear costs; scoring folds resale into machinery NAV.
- **Exact source symbols.** `machinery.ts#applyMachineWear`, `#weatherWearMultiplier`, `#terrainFuelUplift`, `#breakdownHazard`, `#machineGrounded`, `#GROUNDED_CONDITION`, `#machineFuelBurnL`, `#COLD_WEAR_MULTIPLIER`.

No open findings. All worst-case multipliers are reachable from current source (`source-verified`), and none is a dead helper with no live caller.
