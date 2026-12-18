# Stage 5: Field conditions and wear

**Stage verdict: Fully functional** — evidence class **source-verified**. No runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | Condition/hours/mud hours/fuel tank read by `get_machinery_status`; weather context derived from field/soil/weather seams |
| Reachable | PASS | `construct` order on a trafficable (or explicitly overridden) field is reachable from the opening scenario |
| Executed | PASS | Per-tick machinery system applies wear, weather multiplier and fuel draw to the working machine |
| Effective | PASS | Mud/frost/forced-site factors change condition, hours, mud-work stamp and fuel; 5 L/h loader burn debits the tank |
| Observable and recoverable | PASS | `mudWorkHours`, `weatherWearDeltaPct`, `lowFuelReserve`, `FUEL_RESERVE_LOW`, `get_field_status` enabling tool |
| Settled and durable | PASS | Resale recomputed through `withRecomputedResale`; fuel/wear costs posted once by `postWorkOrderCosts` |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run executed |

## Complete trace

- **Public tool/action & schema:** `get_machinery_status` (`machinery`, order 43) publishes `condition`, `engineHours`, `mudWorkHours`, `weatherWearDeltaPct`, `fuelTankL`, `fuelCapacityL`, `usableFuelL`, `lowFuelReserve`, `freezing`, `coldStartRiskPct` (691–822); `refuel` (machinery logistics) resolves an empty tank.
- **Registration & availability predicate:** status/logistics tools are unique, provider-visible, phase `M/A/E`.
- **Handler:** `src/farmbench/engine/machinery-system.ts#createMachinerySystem` (258–763) — operating-order lookup includes the working machine via `workingMachineId` (318–329); wear at 438–529; fuel draw at 377–420; pause sets at 531–549.
- **Engine mutation:** `src/farmbench/engine/machinery.ts#applyMachineWear` (265–295) and `#weatherWearMultiplier` (179–202), `#terrainFuelUplift` (205–224), `#machineFuelBurnL` (1552–1583), `#withRecomputedResale` (561–574).
- **Scheduler/Night caller:** the machinery tick system runs on completed ticks; `src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts` (2127–2194) posts fuel/wear money.
- **Persisted state & invariants:** `machine.condition`, `engineHours`, `mudWorkHours`, `weatherWearDeltaPct`, `fuelTankL`; invariant check after invoke (`src/farmbench/runner/dispatcher.ts#invokeToolCore`, 1620).
- **Observation/alert:** `src/farmbench/engine/observe-alerts.ts` mud alert (1687–1698, `enablingTool: 'get_field_status'`), fuel reserve observation (`src/farmbench/engine/machinery.ts#lowFuelReserveObservation`, 1470), `src/farmbench/engine/observe.ts` `fuelReserveByMachine` (266–284).
- **Ledger/NAV settlement:** fuel debit `fuel`/credit `inventory` for tanked machines, wear debit `repairs`/credit `cash` (`postWorkOrderCosts` 2145–2194); condition write updates resale and therefore NAV.
- **Exact source symbols:** `src/farmbench/engine/machinery.ts#MUD_WEAR_MULTIPLIER` (163 = 2.5), `#FROZEN_WEAR_MULTIPLIER` (165 = 1.6), `#FORCED_WORK_WEAR_MULTIPLIER` (173 = 1.5), `#COLD_WEAR_MULTIPLIER` (167 = 4), `#FUEL_TANK_RESERVE_L` (1400 = 5), `#defaultFuelCapacityL` (1534, loader = 70), `#loaderOverloadWearUpliftPct` in `src/farmbench/engine/application-constraints.ts#loaderOverloadWearUpliftPct` (2043).

## Entity-specific checks (prompt section 3, stage 5)

- **Published mud/frost/forced-site factors, source-verified:** `weatherWearMultiplier` returns 2.5 for saturated ground (water ≥ 0.85), 1.6 for frozen ground (`freezing` or temp < 2 °C), multiplied by 1.5 when `trafficOverride` is set; `applyMachineWear` folds it into `wearPoints` capped at 5 and stamps `mudWorkHours`/`weatherWearDeltaPct` when the multiplier > 1 (286–293). `terrainFuelUplift` adds 0.15 mud / 0.05 frozen / 0.10 forced.
- **Wear lands on the bucket, source-verified:** the machinery tick finds an operating order whose `machineId`, `workingMachineId(...)` or `workingHeaderMachineId(...)` equals the machine (318–329), so a bound bucket receives the same `hours`, `wearFactor` and weather context as the power unit (518–527). Resale is recomputed on the same basis (`withRecomputedResale`).
- **5 L/h from the 70 L tank, debited against the correct machine, source-verified:** catalog `skid_loader` has `fuel_l_per_hour: 5` and `fuel_capacity_l: 70`; the bucket's `fuel_l_per_hour`/`fuel_capacity_l` are null (`equipment.json` 422–423, 451, 467). `loaderFuelStamp` stamps every `kind: 'loader'` acquisition — including the bucket — with `fuelCapacityL`/`fuelTankL` from `defaultFuelCapacityL('loader') = 70` (`src/farmbench/tools/registry/machinery.ts#loaderFuelStamp`, 136–151). At runtime only `isPowerUnit` draws fuel (381–409) using `fuelRateLPerHour`, whose loader fallback is 5 L/h (`src/farmbench/engine/machinery-system.ts#FALLBACK_BURN_L_PER_H`, 146–152); `fuelBurnAgainstReserve` debits that machine's tank (413–420, 525–527). So fuel is charged to the actual working loader/power unit, not double-charged to an attached bucket.
- **Cold wear, source-verified:** `wearFactor = (freezing ? COLD_WEAR_MULTIPLIER (4) : 0.5) × (1 + fuelQualityUplift)` (438–440). `COLD_WEAR_MULTIPLIER` is newly exported as the cold-wear authority noted in the prompt.

## Findings

No stage-specific open finding. Note (not ranked): `loaderOverloadWearUpliftPct` is supported by `applyMachineWear` but no live caller passes `loadT`/`ratedLoadT` (only `src/farmbench/engine/machinery-system.ts` calls it, at 497 and 518, without those fields); this is covered by finding SLB-GATES-DEAD in [findings-and-fixes.md](findings-and-fixes.md).

Back to the [pack index](README.md).
