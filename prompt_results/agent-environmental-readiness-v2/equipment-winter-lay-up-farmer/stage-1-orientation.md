# Stage 1 - Orientation

Question: does the agent see which machines are idle and their lay-up state?

Evidence class: source-verified. Runtime: not re-probed.

## What works

- **`get_machinery_status`** (`src/farmbench/tools/registry/machinery.ts:655-848`) publishes per machine `laidUp`, `layUpYearIndex`, `layUpDay`, `sprayerLayUp`, `winterDiesel`, `fuelTankL`, `freezing`, `freezingBasis`, `coldStartRiskPct`, `coldExposureApplicable` and low-fuel state. `layUpStructureId` and `layUpThroughYearIndex` are persisted but not published (`src/farmbench/engine/machinery-system.ts:2550-2560`).
- **The `laid-up` gate is visible in work-order status**: a laid-up machine is excluded from dispatch and the status reports it; `lay_up_machine` itself refuses an already-laid-up machine with `ALREADY_LAID_UP` (`machinery-logistics.ts:1618-1626`).
- **The observation surfaces the state**: `observe-views.ts` publishes machine rows including the lay-up fields and cold risk.
- **Idle vs busy is inferable** from the work-order list (`get_work_orders`) and the machine row's `readyTick`/`availableDay`.

## What is broken or missing

1. **The Night pass decides for the agent.** `applyMachineLayUp` is private and begins with `const automatic = true` (`src/farmbench/engine/machinery-system.ts:2476-2479`), so every eligible machine is laid up and charged 8,500 cents inside the calendar freeze window whether or not the agent asked. `layUpRequested` is only ever set to `false` by writers, so the explicit-request branch is dead code. The tool exists but cannot pre-empt or veto the automatic policy (EWL-01).
2. **No "idle" flag or lay-up recommendation in the status row.** The agent must infer idleness from work orders; there is no field like `layUpEligible`/`layUpRecommended`, and no indication of whether the automatic pass will store this machine tonight.
3. **No cover-protectiveness readout.** `layUpStructureId` is shown, but not whether the shed is intact or has free space (EWL-04).

## Fixes

- Publish `layUpEligible`, `layUpProtective` and `autoLayUpScheduledTonight` in `get_machinery_status` from the same helpers (`layUpCoverActive`, `coveredShedForNightLayUp`).
- Make the automatic policy explicit in the tool description and add a per-machine `skipAutoLayUp` flag, or gate the Night pass on the agent's `layUpRequested` (EWL-01).
- Add an idle flag derived from work orders to the machine row.
