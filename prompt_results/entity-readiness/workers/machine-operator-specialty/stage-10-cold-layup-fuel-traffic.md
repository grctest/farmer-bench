# Stage 10 — Cold start, winter lay-up, fuel reserve and trafficability

**Question:** Do a cold-start penalty and winter lay-up exist and get consumed by the scheduler, does the 5 L reserve block a dry run, can wet/frozen trafficability ground a machine, do these change execution or cost (not just emit a notice), and is recovery reachable through public tools?

## Evidence matrix

| Check | Evidence (file / symbol) | Class |
|---|---|---|
| Cold-start penalty | `machinery.ts#COLD_START_UPSET_PCT` (1585) = 0.25, `#coldStartFailureRisk` (1589), `COLD_WEAR_MULTIPLIER` (167) = 4 consumed at `machinery-system.ts:439` | source-verified |
| Lay-up state and refusal | `machine-capability.ts:173–184` `MACHINE_LAID_UP` + `enablingTool: unlay_machine`; `machinery-system.ts#MACHINE_LAY_UP_NOTICE`; public `lay_up_machine` in `registry/machinery-logistics.ts` | source-verified |
| Fuel reserve gate | `machinery.ts#FUEL_TANK_RESERVE_L` (1400) = 5; `machine-capability.ts:290–304` `FUEL_EMPTY`; `#fuelBurnAgainstReserve` (1504) stalls a tick that would run dry; activation pre-flight at `registry-work-order-activation.ts:961+` | source-verified |
| Trafficability ground | `soil.ts#isTrafficable` (freeze <2 °C, ~95% field capacity); `scheduler/index.ts:1247` pauses on untrafficable field; `trafficOverride` prices extra mud wear/fuel | source-verified |
| Work-window smoke/lightning | `work-windows.ts#workWindowGateForOrder` (340), `SMOKE_RESTRICT_INDEX` 55, lightning 0.06 base; applied on activation and resume, not fresh dispatch | source-verified (MO-07) |
| Cost not just notice | Cold wear, dry-run stall, pause with no fuel/hours charged, mud wear/fuel priced; `workWindowGate` codes carry `restartDelayHours` | source-verified |
| Recovery via public tools | `refuel`, `unlay_machine` (or `draw_machine_from_layup`), `repair_machine`, `manage_work_windows`, `install_tile`, `advance_one_day`, `resume_work_order` | source-verified |

## Complete trace

- **Public tool/action + schema:** `refuel`, `lay_up_machine`, `unlay_machine`, `manage_work_windows`, `resume_work_order`, `activate_work_order`, `advance_one_day`.
- **Registration / availability:** machinery-logistics group; work-window group (order 108.0, `enable`/`read`); scheduler resume at 45.
- **Handler:** `machineCapabilityVerdict`, `fuelBurnAgainstReserve`, `workWindowGateForOrder`, `isTrafficable`.
- **Engine mutation:** `fuelTankL`, `condition` (cold wear), `mudWorkHours`, order pause/resume stamps; no hours minted on a dry tick.
- **Scheduler/Night caller:** `runScheduler` active-order revalidation; `createMachinerySystem` nightly lay-up/odometer/cold-exposure pass; `advanceWorkWindowNight` caches next-day flags.
- **Persisted state/invariants:** machine seams, `extendedSystems.workWindow`, `workOrders.pausedReason`; invariants after tick.
- **Observation/alert:** `COLD_START_REFUSED`/`MACHINE_LAID_UP`/`FUEL_EMPTY` with enabling tools; `workWindowAlerts`; `MACHINE_DELIVERED` notice.
- **Ledger/NAV:** refuel draws yard tank/diesel quote through `machinery.ts#dieselQuoteCentsPerL` and `#fuelDeliveryCostCents`; dry-run pause posts no cost.
- **Exact source symbols:** `COLD_START_UPSET_PCT`, `coldStartFailureRisk`, `COLD_WEAR_MULTIPLIER`, `FUEL_TANK_RESERVE_L`, `fuelBurnAgainstReserve`, `machineCapabilityVerdict`, `workWindowGateForOrder`, `isTrafficable`, `lay_up_machine`.

## Assessment

**Partial.** Cold start, lay-up, 5 L reserve, trafficability and all recovery tools are live and consequential. The smoke/lightning half of "weather can ground a machine" is missing from the scheduler's fresh auto-dispatch path (MO-07), so a queued order can begin work in a restricted window.
