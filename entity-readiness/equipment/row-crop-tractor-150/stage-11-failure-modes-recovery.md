# Stage 11 — Failure modes and recovery

**Stage verdict:** Partially functional. Evidence `source-verified`; runtime `not re-probed`.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| Breakdown → `repair_machine` | `machinery-system.ts:229-247,262-275`; `observe-alerts.ts#NOTICE_TOOL_BY_CODE:1499` (`MACHINE_BREAKDOWN → repair_machine`) | `source-verified` | Observable/recoverable | Pass |
| Empty tank → `FUEL_RESERVE_LOW` notice + pause, refuel path | `machinery.ts#lowFuelReserveObservation:889-905`; `machinery-system.ts:253-288,923-952` | `source-verified` | Observable/recoverable | Partial — notice passive, no `enablingTool` (`RC150-007`) |
| Grounded field → fail safe | `machineGrounded:machinery.ts:401-403`; `machine-capability.ts:81-92`; `capacity.ts:90-92` | `source-verified` | Reachable | Pass |
| Cold-start refusal → winter fuel / lay-up | `coldStartFailureRisk:machinery.ts:997-1004`; `refuel` grade winter (`machinery-logistics.ts:206-213,250-260`); status readout inverted (`machinery.ts:279-281`) | `source-verified` | Observable | **Fail** (`RC150-002`) |
| Overdue calibration → `calibrate_equipment` | `calibrateToolEntry:machinery-logistics.ts:41-179`; notice codes `SPRAYER_UNCALIBRATED`/`PLANTER_UNCALIBRATED`/`TYRES_UNCALIBRATED` have no enabling tool | `source-verified` | Observable | Partial (`RC150-007`, `RC150-004`) |
| Missing parts → `PARTS_UNAVAILABLE` / `repairPartsDelayDays` | `machinery-repair.ts:117-157`; `machinery.ts#repairPartsDelayDays:540-546` | `source-verified` | Observable/recoverable | Pass |
| Lien-blocked sale → `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool: release_lien` | `machinery.ts:526-540`; `machinery-auction.ts:158-173,348-363` | `source-verified` | Observable/recoverable | Pass (notice passive in observation, `RC150-007`) |
| Rejected configure → `IMPLEMENT_INCOMPATIBLE`, non-destructive | `machinery-configure.ts:76-160,220-241`; `checkMachineConfigure:machinery.ts:463-524` | `source-verified` | Observable/recoverable | Pass |
| Rejected work order rolls back without consuming hours/cash/inventory | `registry-work-order-activation.ts:783-869` rejections return `state`; `dispatcher.ts:1169-1179` rejects invalid args before handlers; `applyEffects` is the only cash writer | `source-verified` | Executed | Pass |
| Rejections cannot crash the harness | No unbounded caller numbers reach `breakdownHazard` (RangeError only if hours<0 from engine callers), `repairDowntimeDays`, `auctionRealisedGrossCents` (validates) | `source-verified` | Repeatable | Pass |

## Full end-to-end trace

- **Public tool / exact schema:** the recovery actions are `repair_machine`, `refuel`, `calibrate_equipment`, `lay_up_machine`, `release_lien`, `relist_machine_auction`, `schedule_maintenance`, `activate_work_order` — all closed schemas documented in stages 1–10.
- **Registration / availability predicate:** each registered once (`registry.ts:431-441`); `release_lien` in `tools/registry/finance-credit.ts`; no machinery availability predicate except `hire_contractor` (`registry.ts:510-512`).
- **Handler:** rejection branches enumerated above; all mutation handlers use `applyEffects` or explicit state writes only after validation.
- **Engine mutation:** successful recovery mutates `machine.outOfService/readyTick/condition/fuelTankL/calibrationDays/laidUp`, `machineAuctions` status, `programsState` lien; failed recovery returns the original `state` object.
- **Scheduler / Night caller:** `completeReadyRepairs` (`machinery-system.ts:493-533`), `runScheduledMaintenance` (`:1139-1235`), `applyMachineLayUp` (`:990-1057`), `deliverDueFuel` (`:535-612`) run at their respective phases.
- **Persisted state + invariants:** all recovery writes are state-immutable spreads; `assertStateInvariants` runs each tick (`tick.ts:102-104`); notice ids deduped via `uniqueNoticeId` (`core/ids.ts`).
- **Observation / alert:** enabling-tool map `NOTICE_TOOL_BY_CODE` (`observe-alerts.ts:1495-1547`) covers only `MACHINE_BREAKDOWN`, `DUE_SERVICE`, `shop:*` plus unrelated codes; the remaining tractor codes fall through to `passiveNotices` (`observe-views.ts:2213-2229`) (`RC150-007`).
- **Ledger / NAV settlement:** recovery costs post once (repair `machinery-repair.ts:236-262`, lay-up `machinery-logistics.ts:751-767`, service `machinery-system.ts:1196-1213`); no rejected path posts a ledger row.
- **Callers / rollback / duplicates / units:** dispatcher validates before handler (`dispatcher.ts:1156-1179`) and normalizes at `:1387`; idempotency cache keyed by `callId` (`:1150-1151`); rejection codes are specific and non-destructive.

## Finding references

- `RC150-007` — missing named enabling tools for most tractor notices (Medium).
- `RC150-002` — cold-start readout inverted (High).
- `RC150-004` — overdue planter has no persisted consequence to recover into (Medium).
- `RC150-012` — `machine_id` alias rejected pre-normalization (Low).
