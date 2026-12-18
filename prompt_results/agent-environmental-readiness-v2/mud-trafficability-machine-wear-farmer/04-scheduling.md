# Stage 4 — Scheduling

Question: does the scheduler refuse or reschedule blocked work, not just warn?

## What works

- **source-verified** `src/farmbench/engine/scheduler/index.ts` refuses/pauses work on
  `field.trafficable === false` unless the order carries `trafficOverride`
  (`:971-1001` active, `:1247-1253` queued, `:1809-1819` weather/zone resume,
  `:1887-1897` repair resume). `trafficOverrideFor` (`:588-592`) reads
  `order.trafficOverride` or `effectData.trafficOverride`.
- **source-verified** the Night auto-resume path (`:1769-1866`) feeds the real
  field-trafficability verdict into `autoResumeDecision` via `workWindowGateForDispatch`
  (`:598-610`), so a paused order holds with `FIELD_NOT_TRAFFICABLE` and an enabling tool
  rather than resuming into mud (`scheduler/carry-over.ts:665-691`).
- **source-verified** a forced pass is priced: `postWorkOrderCosts` charges fuel and wear
  (`:2127-2204`), the machinery tick applies the same soil context to condition
  (`machinery-system.ts:360-366, 385, 497-528`), and `trafficOverride` adds 1.5× wear and a
  0.1 fuel uplift on top of the mud/frozen terms (`machinery.ts:167-175, 199-224`).
- **source-verified** contractor field work checks live soil trafficability before
  settling (`coop-system.ts:1040, 1271-1278`).

## Gaps

- **source-verified (carried, F2)** dispatch trusts the cached boolean, not
  `isTrafficable(field.soil)`: `field?.trafficable ?? true` (`:604`) and the four direct
  reads above. `runScheduler` contains no call to `isTrafficable`. Agronomy refreshes the
  flag four times a day, and the scheduler runs one tick before agronomy in
  `CANONICAL_SYSTEM_ORDER` (`tick.ts:26-40`), so the worst case is one phase of work on
  newly-unfit ground (which the machinery tick then pauses for frozen ground,
  `machinery-system.ts:287-304`). The previous audit rated this High; this audit keeps it
  Medium because the staleness is bounded and backstopped.
- **source-verified** the manual paths are trafficability-blind: `resume_work_order`
  (`registry/scheduler.ts:1388-1391`), `activate_work_order` (`:409`),
  `get_work_order_resume` (`:1227`) and `get_night_resume_plan` (`:1492`) all build
  `workWindow: workWindowGate(state, 'outdoor')` with the `trafficable` argument omitted
  (default `true`, `work-windows.ts:191`), so the `TRAFFICABILITY` hold can never fire there
  even when the field flag is false. The order is reported resumed and is paused again by
  the next dispatch tick.
- **source-verified** the resume-condition vocabulary (`max_soil_moisture`, etc.,
  `carry-over.ts:125-132`) has no trafficability predicate, so an agent must reverse-engineer
  a millimetre threshold from field reads to express "resume when fit".
- **source-verified** `predictedClearTick` in `get_action_capacity` is fed by a rain-only
  forecast that holds soil temperature and ignores ET/drainage (`registry/scheduler.ts:146-185`)
  and returns the entry's 0–6 index, not an absolute tick (`carry-over.ts:506-530`), so the
  "predicted clear tick" is not a usable date.
- **source-verified** trafficability is field-level only: zone-scoped orders and the wear
  context read `field.soil` (`scheduler/index.ts`, `machinery-system.ts:159-202`), never
  `zoneSoils`, so a wet zone inside a trafficable field is not blocked.

## Fix

- `src/farmbench/engine/scheduler/index.ts`: re-evaluate `isTrafficable(field.soil)` at
  dispatch (keep the persisted flag for reporting), and pass the field into
  `resumeContextFor`'s `workWindow` call.
- Add a `trafficable` resume-condition key so an order can express "resume when fit".
- Fix the resume forecast to integrate soil water (ET, drainage) and return an absolute
  tick; or remove `predictedClearTick` until it is honest.
