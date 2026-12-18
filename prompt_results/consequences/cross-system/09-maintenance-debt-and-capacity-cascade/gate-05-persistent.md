# Gate 05 - Persistent

**Gate goal:** hours, condition, debt, repair jobs, contamination and capacity loss survive documented ticks, phases and crop years.

## Trace tuple

| Field | Value |
|---|---|
| Public tool/action and schema | Any work-order tool, `repair_machine`, `manage_shop`, `defer_upkeep`, `lay_up_machine`, `draw_machine_from_layup` |
| Registration / availability predicate | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Handler | See gate 01 |
| Engine mutation | Machine writes in `src/farmbench/engine/machinery.ts`/`machinery-system.ts`; shop records in `src/farmbench/engine/shop.ts`; upkeep rows in `src/farmbench/engine/upkeep.ts` |
| Scheduler / Night caller | `src/farmbench/engine/clock.ts#advancePhase` (`:99-131`) rolls `day 365 -> yearIndex+1, day 1` with no machinery reset; scheduler carry-over (`carry-over.ts`) uses absolute run days |
| Persisted state | Full `FarmState` serialized by `src/farmbench/engine/facade.ts#stateHash` -> `canonicalHash(state)` (`facade.ts:443-445`) and stored by `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` (`:62-107`) |
| Observation / alert | Year-index stamps compared against `state.clock.yearIndex` (`layUpYearIndex`, `lastColdExposureYearIndex`, `calibrationDays`, lease expiry) |
| Recovery action | `draw_machine_from_layup` clears lay-up stamps; `repair_machine`/`schedule_maintenance` clear condition/service debt |
| Buyer / disposal gate | Auction/lease expiry reads use `dayOrdinal` so they survive the boundary (`machinery.ts:688-718`; `machinery-system.ts:1618-1656`) |
| Ledger / NAV settlement | Ledger and machine resale are part of the hashed state; snapshot rows dedupe on `(run_id, tick, state_hash)` (`snapshot-storage.ts:74-82`) |
| Exact source symbol | `src/farmbench/engine/clock.ts#advancePhase`; `src/farmbench/engine/facade.ts#stateHash`; `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl` |
| Evidence class | source-verified |

## What survives (source-verified)

| Fact | Persistence mechanism | Verdict |
|---|---|---|
| Condition, engine hours, odometer, resale | Stored on `MachineState`, never reset at rollover (no rollover code writes machinery) | Survives |
| Service clocks | `engineHours - lastServiceEngineHours` and `odometerKm`; both persist; service resets them | Survives |
| Repair jobs, parts, bay hours | `extendedSystems.shop`, bounded to 12 jobs / 12 parts lines (`shop.ts:34-38`, `:107-119`) | Survives (bounded) |
| Pending downtime | `readyTick` is an absolute tick counter, not a day-of-year | Survives |
| Paused-order age and window | `pausedDays` and `absoluteDueDay` use absolute run days (`carry-over.ts:366-385`, `work-orders.ts:1618-1621`) | Survives |
| Lay-up stamps | `layUpYearIndex` compared to current year; `layUpThroughYearIndex` protects the following year | Survives, with the authority mismatch in gate 06 |
| Cold exposure | `lastColdExposureYearIndex/Day`; `coldExposureCount` intentionally re-bases per year (`machinery-system.ts:2639-2643`) | Survives; annual cap re-bases by design |
| Fire / contamination / spills | Stamped on the machine; fire cash loss once-keyed (`machinery-system.ts:1747-1813`) | Survives |
| Upkeep rows and debt points | `state.upkeep.items` | Survives |
| Upkeep **time-weighted deferral age** | `deferredFromDay` holds only a day-of-year (1..365); `#upkeepTimeWeightedDebtPoints` subtracts `clock.day - deferredFromDay` and clamps at 0 (`upkeep.ts:354-369`) | **Does NOT survive the year boundary** - at day 10 of the next year an item deferred on day 350 yields `max(0, 10-350)=0`, so the weighted clock restarts from zero |
| Capacity loss | Derived every tick from persisted machines (`capacity.ts:343-408`) | Survives |

The year-boundary defect is under-accrual (the old deferral time is forgotten), not a silent heal of the debt points themselves: `debtPoints` stay on the item and the flat accrual keeps posting.

## Verdict

**PASS with one defect.** All machinery, shop, work-order and liability state survives ticks, phases and the crop-year rollover; the deferred-upkeep time-weighted clock does not, because it stores a day-of-year rather than an absolute day.
