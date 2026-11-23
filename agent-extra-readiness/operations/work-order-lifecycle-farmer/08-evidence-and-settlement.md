# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed 365-day year produce observable evidence that the lifecycle holds, or is it cosmetic?

## Intended contract (docs)

`lat.md/simulation.md#Phase clock` (line 9) fixes four phases/day and a nightly settlement close; `lat.md/core-primitives.md#Calendar` pins 365 days × 4 phases = 1460 ticks. `lat.md/tools.md#Observations` (lines 21–25) says terminal work orders are filtered from the observation and previous-day results are published. `lat.md/runner-scripts.md#Scripted farm driver` (lines 7–11) describes the deterministic 365-day driver.

## What works

- A seed-1 dispatcher year completes all 1460 ticks without a harness fault when driven through `end_phase`/`end_day`: probe4 ran a 40-acre till order through a full year (`ticks:1460`, `firstFailure:null`, `harnessErrors:0`, final clock `yearIndex:1, day:1, phase:'morning', ticks:1460`).
- Real economic settlement is observable: probe4 final cash fell from `10,000,000` to `9,247,133` cents across the year; the CLI no-op year produced `1460 steps`, `finalHash 8a648f99…`, `navCents 19359296`; the scripted driver produced `1460 ticks`, `finalHash b5ec822f…`, 1 harvested lot, 1 sold lot, 671,688 cents crop sale revenue, 199,583 cents livestock revenue.
- `get_work_orders` remains callable at year end (`ok:true`) and exposes terminal orders even though observation filters them, so a diligent agent can retrieve lifecycle history.

## What is broken or missing for an AI agent

- **The year-long probe's order never completed.** The 40-acre utility-tractor order paused at tick 1 on `"machine refuel — tank dry"` (86.4%) and was cancelled at tick 88; it stayed `cancelled` through all 1460 ticks. The final observation showed `workOrderCount:0`, `workOrders:[]` because terminal orders are filtered. So the only lifecycle evidence left in the agent's primary view is *absence*, and the agent must know to call `get_work_orders` to discover that its order died. This is the refuel-pause defect (stages 4/5) surfacing at full-horizon scale.
- **No lifecycle-specific evidence in CLI/standard outputs.** Neither `farmbench run --seed 1` nor `--driver scripted_farm_year` prints work-order statuses, completion counts, transition histories, or settlement-per-order. The evidence is indirect (NAV, cash, harvested lots), so a reviewer cannot tell from a fixed-seed year whether transitions were legal or terminal orders stayed immutable. The lifecycle is therefore effectively cosmetic at the reporting layer.
- **`unload_grain`-class dead orders would be invisible:** an accepted operation with no consumer (stage 3) can complete with no effect and leaves no settlement signal.

## Fix

1. Add a bounded `workOrderLifecycle` summary to the end-of-run report and to `buildObservation`: counts by terminal status, per-order `{id, operation, status, progress, completedDay, cancelledReason, settlementCode}` for the last N orders. This makes legality and immutability observable at the 365-day horizon.
2. Emit a distinct `WORK_ORDER_SETTLED` / `WORK_ORDER_CANCELLED` notice with the order id and settlement code so a refuel-cancel like probe4's appears in the agent's notice stream.
3. Fix the refuel-pause dead end (stage 4) so a normal full-year order reaches `complete` and produces a completion/settlement record.

## Evidence citations

`src/farmbench/engine/observe.ts#buildObservation:1584` (terminal filter); `src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`; `src/farmbench/runner/dispatcher.ts#invokeTool`; probe4 `season`/`finalObservation`/`getWorkOrdersFinal`; probe4b `firstComplete`; CLI `bun run farmbench run --seed 1` and `bun run farmbench run --driver scripted_farm_year --seed 1` outputs; `lat.md/simulation.md#Phase clock`, `lat.md/runner-scripts.md#Scripted farm driver`.
