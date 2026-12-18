# Stage 5 — Consumer system (scheduler)

**Question:** does `runScheduler` read the freshly produced trafficability, or
the previous tick's value? Does the read cause real settlement?

**Verdict: it reads the previous tick's value. The read is real and
settlement-bearing, but two consumer paths disagree about which truth to use.**

## Design intent (lat.md, non-test docs)

- `lat.md/scheduler.md#Scheduling loop` — `createSchedulerSystem` wraps
  `runScheduler`, posts fuel and wear, gates crop completion and enforces
  qualification / fatigue; dispatch order comes from `sortWorkOrders`
  (scheduler.md:57–63).
- `lat.md/scheduler.md#Work orders` — `trafficOverride` lets the scheduler
  permit forced work on untrafficable ground and price extra mud wear/fuel
  (scheduler.md:13).
- `lat.md/weather.md#Work windows` — `workWindowGate` returns a cached day and
  restart delay so work owners can refuse work with an actionable reason.

## Source-verified trace

1. `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` (2282–2287)
   is the tick system named `'scheduler'`; it calls `runScheduler` at 2528–2536
   and then posts completion records, fuel and wear (2537–2570). Live caller:
   `systems.ts#createStandardSystems` (160–174) → `facade.ts#endPhase` →
   `runTick`.
2. `runScheduler` (655–663) indexes fields from the incoming state:
   `fieldById = new Map(state.fields.map(f => [f.id, f]))` (686–688).
   It reads `field.trafficable` at:
   - 971 in the active-order gate (`(!field.trafficable && !trafficOverrideFor(order))`
     → pause with `FIELD_NOT_TRAFFICABLE`-style reason and `advance_one_day`
     enabling tool, 969–1002);
   - 1249 in the queued-dispatch gate;
   - 1811 in the auto-resume dispatch gate, plus `workWindowGateForDispatch`
     at 1821–1826 and 1923;
   - 1889 in another dispatch gate.
3. `workWindowGateForDispatch` (598–610) builds
   `const trafficable = (field?.trafficable ?? true) || trafficOverrideFor(order)`
   and calls `workWindowGateForOrder(state, order.operation, trafficable,
   { activeEvents, completedTick })`. `activeEvents` only feeds smoke in
   `assessWorkWindow` (`work-windows.ts:189–297`); trafficability is solely the
   passed flag. So there is no live re-derivation from soil/flood at dispatch.
4. Divergent second consumer path — `src/farmbench/tools/registry/scheduler.ts#
   resumeContextFor` (1545–1567) passes `field` but sets
   `workWindow: workWindowGate(state, 'outdoor')`. `work-windows.ts#
   workWindowGate` (304–307) defaults `trafficable = true`, so the
   `TRAFFICABILITY` hold branch in `engine/scheduler/carry-over.ts#
   autoResumeDecision` (671–690) can never fire from this path. Live callers:
   `resume_work_order` (registry/scheduler.ts:1388–1391), `can_resume` advisor
   (1225–1227), plus 409 and 1492.
5. `engine/scheduler/index.ts#observedConditionsForOrder` (543–584), used by
   both paths (1842, 1945, 2482 and registry/scheduler.ts:1563), reports soil
   temp/moisture, wind, rain, smoke and lightning but **no trafficability**, and
   uses `dailyWeather(seed, clock.day)` (550) instead of the regime-aware
   `weatherForRunDay` used by agronomy.

## What works

- The dispatch gate is not a notice: it pauses active orders, holds queued work,
  binds a machine/operator, books fuel/wear and completes work
  (scheduler/index.ts:2537–2570). `trafficOverride` is honoured (587–592).
- Pausing / resuming is observable through work-order status and notices.

## What is broken / missing for an agent

- **F1 (High):** `field.trafficable` read here was written by the previous
  tick's agronomy pass, not this one.
- **F4 (Medium):** manual `resume_work_order` and the `can_resume` advisor use a
  work-window gate with `trafficable = true`, so they can resume an order onto
  ground the automatic scheduler would pause this same tick. Two consumer paths
  use different trafficability truth.
- **F7 (Low):** resume advisor observations come from an un-regimed
  `dailyWeather` curve, disagreeing with the regime-aware truth agronomy
  settled.

## Fix

See [F1, F4 and F7 in findings-and-fixes.md](findings-and-fixes.md): make both
consumer paths read one `effectiveFieldTrafficable` authority (and pass it into
`workWindowGateForDispatch` / `resumeContextFor`), and resolve resume weather
through the regime-aware resolver.
