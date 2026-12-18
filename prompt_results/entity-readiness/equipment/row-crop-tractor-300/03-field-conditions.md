# Stage 3: Best and worst field conditions (trafficability, mud, frost, wear, fuel)

**Stage verdict: Fully functional** — evidence class **source-verified**; no runtime probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | Wear/weather/fuel helpers exported from `machinery.ts`; `manage_work_windows` and `get_field_status` expose trafficability. |
| Reachable | PASS | Weather/soil context flows from persisted field state through `createMachinerySystem`; no caller-supplied multiplier. |
| Executed | PASS | `applyMachineWear` and `machineFuelBurnL` run in the Night fleet pass on progress-bearing orders. |
| Effective | PASS | Condition, engine hours, resale, `mudWorkHours`, `weatherWearDeltaPct`, fuel tank all persist. |
| Observable and recoverable | PASS | `MACHINE_GROUNDED`, mud alert, `FUEL_RESERVE_LOW`, `manage_work_windows`/`install_tile` enabling tools. |
| Settled and durable | PASS | `withRecomputedResale` single condition/resale write; fuel expense posted against inventory. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run. |

## Trace

- **Best case.** Dry, trafficable field, tank above 5 L reserve: `weatherWearMultiplier(undefined)=1`, `terrainFuelUplift=0`, warm `wearFactor = 0.5` (`machinery-system.ts:439`), burn from catalog 26 L/h (`machineFuelBurnL`).
- **Worst case.** Mud (water fraction ≥ 0.85) → `MUD_WEAR_MULTIPLIER` 2.5 and `MUD_FUEL_UPLIFT` 0.15; frozen (< 2 °C) → `FROZEN_WEAR_MULTIPLIER` 1.6 and 0.05 fuel; forced untrafficable (`trafficOverride`) → ×1.5 wear and 0.10 fuel; cold-season work uses `COLD_WEAR_MULTIPLIER` 4 vs warm 0.5 (`machinery.ts:158–201, 438–440`).
- **Exact wear formula.** `applyMachineWear`: `baseWear = hours × wearFactor × 0.1`; `wearPoints = min(5, baseWear × weatherMultiplier × (1 + overloadWearUplift))`; condition floored at 0; engine hours advanced; resale recomputed (`machinery.ts:265–295`). For a tractor `overloadWearUplift = 0`, so the prompt's `min(5, hours × wearFactor × 0.1 × weatherWearMultiplier)` holds exactly.
- **Grounding.** `machineGrounded` = `condition < GROUNDED_CONDITION` (40) (`machinery.ts:651, 722`); `createMachinerySystem` stops wear/hours and pauses bound orders with `machine grounded — service required` (`machinery-system.ts:335–343, 541–552`); `machineWorkRateFactor` returns 0 below 40.
- **Fuel.** `machineFuelBurnL(hours, 26, calibrationUplift, terrainUplift, qualityUplift)`; `fuelBurnAgainstReserve` keeps ≥ `FUEL_TANK_RESERVE_L` 5 L and marks `dry`/`lowReserve`; a dry tank pauses the order with `machine refuel — tank dry` (`machinery-system.ts:588–600`). Orders carry `trafficOverride` and the scheduler prices mud wear/fuel (`scheduler/work-orders.ts`, `scheduler/index.ts#postWorkOrderCosts`).
- **Trafficability.** `soil.ts#isTrafficable` gates freeze (< 2 °C) and ~95% field capacity; `work-windows.ts#assessWorkWindow` emits `TRAFFICABILITY` with enabling tool `manage_work_windows`/`install_tile`; `field-work.ts` refuses closed windows with `WORK_WINDOW_CLOSED`.
- **Symbols.** `machinery.ts#applyMachineWear`, `#weatherWearMultiplier`, `#terrainFuelUplift`, `#machineFuelBurnL`, `#machineGrounded`, `#GROUNDED_CONDITION`, `#COLD_WEAR_MULTIPLIER`, `#fuelBurnAgainstReserve`, `#FUEL_TANK_RESERVE_L`; `machinery-system.ts#createMachinerySystem` (wear pass); `weather.ts`/`soil.ts`/`work-windows.ts` gates; `observe-alerts.ts` mud/cold alerts.

## Entity-specific checks

- Weather/wear arithmetic is computed from catalog 26 L/h and 500 L capacity, never caller-supplied.
- Grounded or laid-up machines are excluded from binding (`machine-capability.ts#machineCapabilityVerdict`, `resolveFleetBinding`).
- A frozen field that freezes *after* a valid order is created is paused rather than worn harder, unless `trafficOverride` is set (`machinery-system.ts:275–304`) — a deliberate, disclosed design.
- Cold-season `wearFactor` is 4 while warm is 0.5 — source-verified; constant `COLD_WEAR_MULTIPLIER` exported.

## Findings

- No stage-specific finding.

Back to the [pack index](README.md).
