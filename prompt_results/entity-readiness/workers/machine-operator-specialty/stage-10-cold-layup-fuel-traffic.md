# Stage 10 — Cold start, winter lay-up, fuel reserve and trafficability

**Gate result: Exposed PASS · Reachable PASS · Executed PARTIAL · Effective PARTIAL · Observable PASS · Settled PASS · Repeatable PARTIAL.**

All four mechanics exist and change state/cost rather than merely emitting a notice: cold start raises breakdown/cold-soak loss, lay-up posts a storage charge and protects condition, the 5 L reserve stalls dry work and raises a low-reserve alert, and untrafficable ground pauses work unless a priced `trafficOverride` is set. The gaps are that these consequences are **post-hoc** (no pre-binding fuel/condition check for a planned burn) and that a laid-up machine is not blocked from work and has no public recovery tool. All claims below are **source-verified**.

## Public tool / action and schema

| Public entry | Domain / phase | Registration & availability | Schema surface |
|---|---|---|---|
| `refuel` (`tools/registry/machinery-logistics.ts:185`) | `machinery`, `M/A/E` | `refuelToolEntry` imported into `machineryToolEntries` (`machinery.ts:74,1506`) | fallback keys `machineId`, `litres`/`fuelLitres`, `source`; posts fuel purchase |
| `lay_up_machine` (`machinery-logistics.ts:708`) | `machinery`, `M/A/E` | `layUpToolEntry` imported at `machinery.ts:75,1507` | fallback keys `machineId`, `daysUntilFreeze`, `fuelLitres`; sets `layUpRequested: true` |
| `winterise_irrigation` (`field-work.ts:254`) | `field_work` | field-work group | irrigation seam, adjacent but not a machine-binding gate |
| `start_work_order` / `activate_work_order` with `trafficOverride` carried in `effectData` | `scheduler` | scheduler group | fallback keys include `fieldId`, `machineId`, `operatorId` |

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| 5 L reserve is unreachable; usable litres are tank minus 5 | `engine/machinery.ts:819,888-905` (`lowFuelReserveObservation`) | source-verified |
| Burn against reserve; a burn exceeding usable litres stalls the order after consuming the floor | `engine/machinery.ts:912-932` (`fuelBurnAgainstReserve`); `engine/machinery-system.ts:243-258,276-288` (pause reason `machine refuel — tank dry`) | source-verified |
| Fuel burn is posted to ledger with bulk/shock/macro pricing | `engine/scheduler/index.ts:1203-1254` (`postWorkOrderCosts`) | source-verified |
| Cold-start risk raises breakdown probability and freezing wear multiplier | `engine/machinery.ts:998` (`coldStartFailureRisk`); `engine/machinery-system.ts:181-218` | source-verified |
| Cold-soak removes condition/resale when not laid up; laid-up machine protected | `engine/machinery-system.ts:1064-1108` (`applyMachineColdExposure`) | source-verified |
| `lay_up_machine` posts storage cost and stamps `laidUp` at Night | `tools/registry/machinery-logistics.ts:705-773`; `engine/machinery-system.ts:990-1056` (`MACHINE_LAY_UP_COST_CENTS = 8500`) | source-verified |
| `laidUp` never gates work-order binding and no un-lay-up tool exists | grep: `laidUp` only in machinery-system/observe; `machinery-logistics.ts` exposes only `lay_up_machine` | source-verified |
| Untrafficable field pauses work; `trafficOverride` permits forced work with priced mud wear/fuel | `engine/scheduler/index.ts:549-565,722-729,1563-1585`; `scheduler/work-orders.ts#WorkOrderEffectData` | source-verified |
| Frozen/wet trafficability predicate | `engine/soil.ts#isTrafficable`; `weather.md` documents two gates (frozen <2 °C, ~95% field capacity) | source-verified |
| Recovery tools reachable: refuel, repair, wait for trafficability / resume | `tools/registry/machinery-logistics.ts:185`; `machinery-repair.ts:33`; `scheduler.ts:1090` (`resume_work_order`) | source-verified |

## Full trace

1. **Public action:** `refuel`, `lay_up_machine`, `winterise_irrigation`, `start_work_order`/`activate_work_order` (with `trafficOverride` in effect data), `resume_work_order`.
2. **Registration/availability:** all non-placeholder machinery/scheduler/field-work tools; `lay_up_machine` phase `M/A/E`; no hidden prereq beyond owning a machine.
3. **Validation/normalization:** generated closed schemas; `refuel`/`lay_up_machine` validate machine ownership and positive litres.
4. **Handler:** `refuel` posts fuel and raises `fuelTankL`; `lay_up_machine` stamps `layUpRequested`.
5. **Engine mutation:** Night `applyMachineLayUp` posts `repairs`/`cash` and stamps `laidUp`/`layUpYearIndex`; `applyMachineColdExposure` reduces condition when exposed; `fuelBurnAgainstReserve` lowers tank and `dry` pauses the bound order.
6. **Scheduler / Night caller:** `createMachinerySystem` (`machinery-system.ts:155-309`) drives cold, fuel, lay-up and notices; `createSchedulerSystem` (`scheduler/index.ts:1317`) posts fuel at completion and honours `trafficOverride` for wear/fuel.
7. **Persisted state + invariants:** `fuelTankL`, `layUpRequested`, `laidUp`, `layUpYearIndex`, `coldStartRiskPct`, `coldExposureCount` on `MachineState`; non-negative safe-integer sweep on machine values (`invariants.ts:896-903`).
8. **Observation / alert:** `FUEL_RESERVE_LOW` (`machinery.ts:877`), cold-start alert naming `refuel` (`observe-alerts.ts:927-928`), `MACHINE_LAID_UP` (`machinery-system.ts:971`), paused-order recovery alert naming `repair_machine`/`activate_work_order`.
9. **Ledger / NAV settlement:** fuel `fuel`/`cash`, lay-up `repairs`/`cash`, cold-soak condition loss via `withRecomputedResale` → NAV machinery bucket (`scoring.ts:461`).

## Gaps carried to `findings-and-fixes.md`

- `F-12` — **Medium.** Add a pre-binding fuel-reserve estimate to `machineCapabilityVerdict` (compute planned burn vs `usableL`), gate binding on `laidUp === true` with an explicit `unlay_machine` recovery action, and treat trafficability wait/resume as already satisfied.
