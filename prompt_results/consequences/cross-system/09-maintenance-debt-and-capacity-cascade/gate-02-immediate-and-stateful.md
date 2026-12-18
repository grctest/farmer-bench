# Gate 02 - Immediate and stateful

**Gate goal:** the first effect changes persisted condition, hours, debt, fuel, out-of-service or work-order state.

## Trace tuple

| Field | Value |
|---|---|
| Public tool/action and schema | `repair_machine`, `schedule_maintenance`, `manage_shop`, `defer_upkeep`, `lay_up_machine`, `draw_machine_from_layup`, `refuel`, `calibrate_equipment` (see gate 01 for schemas) |
| Registration / availability predicate | Registered and provider-visible through `src/farmbench/tools/registry.ts#TOOL_REGISTRY` / `#providerVisibleTools`; no state predicate beyond phase |
| Handler | `src/farmbench/tools/registry/machinery-repair.ts:92-495`; `src/farmbench/tools/registry/machinery.ts:1618-1673`; `src/farmbench/tools/registry/shop.ts:33-131`; `src/farmbench/tools/registry/finance.ts:880-989`; `src/farmbench/tools/registry/machinery-logistics.ts:1539-1743` |
| Engine mutation | `src/farmbench/engine/machinery.ts#repairMachine` (`:466-475`) -> `#withRecomputedResale` (`:561-574`); `src/farmbench/engine/upkeep.ts#deferUpkeepItem` (`:154-160`); `src/farmbench/engine/shop.ts#orderParts` (`:179-234`) / `#openRepairJob` (`:308-423`) |
| Scheduler / Night caller | `src/farmbench/engine/machinery-system.ts#createMachinerySystem` (wear, breakdown, fuel draw, odometer); `#runScheduledMaintenance` (`:2680-2802`); `src/farmbench/engine/finance/obligations-night.ts#upkeepReserveNight` (`:645-694`) |
| Persisted state | See exact before/after rows below |
| Observation / alert | `SERVICE_DUE`, `MACHINE_GROUNDED`, `MAINTENANCE_COMPLETED`, `MAINTENANCE_DEFERRED`, `MACHINE_LAID_UP`, `FUEL_RESERVE_LOW`, `MACHINE_COLD_EXPOSURE`, `UPKEEP_DEBT_ACCRUAL` notices; `machine:condition_service:*`, `machine:cold_start:*` alerts |
| Recovery action | `repair_machine`, `schedule_maintenance`, `manage_shop complete`, `draw_machine_from_layup`, `refuel` |
| Buyer / disposal gate | None on these mutations; sale gates are separate (gate 08) |
| Ledger / NAV settlement | `repairs` debit with `cash`/`inventory` credit on each paid action; condition writes move the machinery NAV bucket through `resaleValueCents` |
| Exact source symbol | `src/farmbench/engine/machinery.ts#applyMachineWear` (`:265`), `#repairMachine` (`:466`), `#withRecomputedResale` (`:561`); `src/farmbench/engine/machinery-system.ts#createMachinerySystem` (`:258`); `src/farmbench/engine/shop.ts#openRepairJob` (`:308`) |
| Evidence class | source-verified |

## Exact first persisted effect per trigger

| Trigger | Before (source shape) | After (source write) |
|---|---|---|
| Field work | `condition c`, `engineHours h`, `odometerKm o` | `condition max(0, c - min(5, hours*wearFactor*0.1*weather*(1+overload)))`, `engineHours h+hours`, `odometerKm o + hours*10`, `resaleValueCents` recomputed (`machinery.ts:265-295`, `:2177-2190`, `machinery-system.ts:518-528`) |
| Breakdown | serviceable machine | `outOfService: true`, `readyTick = ticks + repairQuote.days*4`, `workshopJobId`, `repairTimeDays`, `partsStatus`; bound order becomes `paused_operator` with `pausedReason: 'machine breakdown'` (`machinery-system.ts:484-509`, `:559-570`) |
| Fuel exhaustion | `fuelTankL > 5` | `fuelTankL` reduced to the 5 L reserve; order `paused_operator` reason `'machine refuel — tank dry'` (`machinery-system.ts:413-420`, `:511-517`, `:588-600`) |
| `repair_machine` | `condition c`, in service | `condition c+gainApplied` (clamped 100), `resaleValueCents` recomputed, `outOfService: true`, `readyTick` in the future, `repairResumeWorkOrderIds` rewritten (`machinery-repair.ts:369-388`) |
| `schedule_maintenance` | `maintenanceScheduled` false | `maintenanceScheduled: true`; at Night, when cash covers the quote, `condition 100`, `lastServiceEngineHours = engineHours`, `odometerKm 0`; otherwise `maintenanceScheduled: false` plus `MAINTENANCE_DEFERRED` (`machinery.ts:1663-1665`, `machinery-system.ts:2723-2746`, `:2755-2762`) |
| `manage_shop open` | parts line q, no job | parts `q-1`, one `RepairJobRecord` appended, machine `outOfService: true`, `readyTick`, `workshopJobId` (`shop.ts:351-399`) |
| `defer_upkeep` | item `due` or new | `status: 'deferred'`, `deferredFromDay: clock.day` (`upkeep.ts:154-160`; `finance.ts:903`, `:976-978`) |
| Night upkeep accrual | no marker | `programsState.funds['upkeep_accrual_tick:<year>:<day>:night'] = 1`, `upkeep_accrual_total:<year>` increased, `repairs`/`cash` posting (`finance-upkeep.ts:106-140`) |
| Cold exposure | `condition c`, count n | `condition c-loss`, `coldExposureCount n+1`, `lastColdExposureYearIndex/Day` stamped (`machinery-system.ts:2650-2659`) |
| Night lay-up | idle machine | `laidUp: true`, `layUpStructureId`, `layUpYearIndex`, `layUpThroughYearIndex`, `repairs`/`cash` 8,500c posting (`machinery-system.ts:2495-2537`) |

No trigger in this table is a notice-only or caller-label change: every row writes a persisted engine field, and each write is the state later read by capacity, observation and NAV.

## Verdict

**PASS** - the first effect of every in-scope trigger is a persisted condition, hours, debt, fuel, out-of-service or work-order write, and the write is the same field downstream authorities read.
