# Stage 5 - Burn accounting

Intended behavior: per-operation burn is computed, weight uplift on heavy machines is charged, a dry tank stalls work, and every cost settles to the ledger. `lat.md/machinery-labor.md#Fuel and logistics` cites `machineFuelBurnL` and `machineWeightFuelUpliftPct`; `lat.md/engine-support.md#Effects and commands#Memory and physics` says `planOperation` computes duration and fuel; `lat.md/finance.md#Ledger` requires every money movement to post; `lat.md/scheduler.md#Scheduling loop` says the scheduler posts fuel and wear costs.

## What works now

- Burn is computed from live hours: `machineFuelBurnL` (`src/farmbench/engine/machinery.ts:621-639`) returns `hours * rateLPerHour * (1+uplift)` rounded to 0.01 L; `src/farmbench/engine/machinery-system.ts:98-108` calls it for an active order with `regimeFuelUplift` and `fuelRateLPerHour`.
- Weight uplift is live, not decorative. `machineWeightFuelUpliftPct` (`machinery.ts:533-550`) returns up to 0.15 from `implementWeightKg + ballastKg`; `regimeFuelUplift` (`machinery-system.ts:336-361`) folds it with calibration debits and passes it into burn at `:104-108`. Probe: 20,000 kg ballast yields a 0.10 uplift.
- Tank draw and stockout are real. `machinery-system.ts:158-168` subtracts burn and sets the tank to 0 when it would go negative; `:187-199` pauses the active order with reason `machine refuel — tank dry`. Seed-1 probes: a 200 L tank fell to 128.45 L over one till pass; a 1 L tank on `chisel_plow_12ft` paused with `machine refuel — tank dry`.
- Winter fuel changes risk: cold-start upset is added only for summer diesel in freezing season (`machinery-system.ts:121-129`) and `FUEL_GELLING_RISK` is emitted (`:733-765`).
- Both purchase paths post balanced ledger entries: pump refuel posts `fuel_expense`/`cash` (`machinery-logistics.ts:246-262`), yard draw posts `fuel_expense`/`inventory` at the lot's book value (`:326-365`, probe: 200 L drew 24,000c from the 120c/L opening lot).

## What is broken or missing now

- **F-02 (HIGH): two unreconciled fuel cost tracks double-count fuel and make bulk discipline ineffective.** `postWorkOrderCosts` (`src/farmbench/engine/scheduler/index.ts:929-962`) posts a `fuel` debit plus `cash` credit of `max(1, Round(fuelLitresValue * 100))` at `:937`, with `fuelLitresValue = progressed.hours * 12 * tillageFactor` at `:1149`. That is a flat $12 per worked hour charged in cash regardless of tank level, diesel price, or bulk tier. Both `fuel` and `fuel_expense` are separate expense accounts (`src/farmbench/engine/ledger.ts:86-87`). Probe after one till pass: scheduler `fuel` postings `[6625, 6000]` and purchase `fuel_expense` `[24000]` in the same run; total cash outflows include both the diesel bought and the scheduler's hourly charge. The 5% bulk rebate never changes the $12/h line.
- **F-06 (MEDIUM): dry-stall recovery is undiscoverable.** `buildObservation` special-cases breakdown pauses with `repair_machine` then `activate_work_order` (`src/farmbench/engine/observe.ts:881-883`), but a `machine refuel — tank dry` pause falls through to the bare reason string at `:890`. `resume_work_order` routes through `autoResumeDecision` (`src/farmbench/tools/registry/scheduler.ts:1029`; `src/farmbench/engine/scheduler/carry-over.ts:330`) and refuses operator pauses — probe returned `WORK_ORDER_PAUSED`. The working path is `refuel` then `activate_work_order` (probe confirmed: dry order reactivated with `active`, tank 100 L), but nothing tells the agent.
- **F-04 (MEDIUM): no reserve floor** — burn goes to exactly 0, so "never breach reserve" is not a mechanical target (stage 3).
- **F-05 (MEDIUM): no burn forecast** anywhere on the public surface, so the agent cannot pre-compute litres needed for queued work (stage 1).

## Exact fixes

1. (F-02) Make the scheduler's fuel posting reflect real consumption: pass the machine's `fuelTankL` delta and the marginal delivered price into `postWorkOrderCosts`, and remove the independent $12/h cash debit; credit the diesel inventory asset instead of double-charging cash. If the hourly figure is a calibration fallback, gate it on "machine not in fuel regime" and label it so agents can see which cost model applies. Unify on one `fuel` expense account.
2. (F-06) Add a dry-fuel branch in `src/farmbench/engine/observe.ts:878-892` naming `refuel` then `activate_work_order`, and have `get_work_order_resume` return a `refuel`-specific enablingTool instead of the generic `WORK_ORDER_PAUSED` hold.
3. (F-04) Reserve-aware burn and a `FUEL_RESERVE_LOW` warning (stage 3 fix).
4. (F-05) Publish `forecastBurnL` per queued order in the observation fuel view (stage 1 fix).
