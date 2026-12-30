# 4. Auto resume — does `autoResumeDecision` gate every resume?

**Verdict: works on every path except repair completion.** Manual
`resume_work_order`, `activate_work_order`, the day dispatch loop and the Night
re-validation pass all route through `autoResumeDecision`. The
repair-completion seam in `machinery-system.ts` bypasses it (see
[07-bypass-probe.md](07-bypass-probe.md)).

## What the design says

`lat.md/scheduler.md#Carry-over and resume`: "`autoResumeDecision` is the
re-validation state machine: a closed window cancels, an operator pause is never
auto-resumed, and unmet gates hold the order until fresh conditions are
observed." `lat.md/scheduler.md#Scheduling loop` adds that the Night tick
cancels paused orders past the age cap before dispatch.

## What the code does

`src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` is the single
decision function. Its branches, in execution order, are:

1. `isPastAutoCancelThreshold(pausedDays)` (`>= 21`) → `cancel`.
2. A supplied cached `workWindow` of `SMOKE_RESTRICTED` /
   `LIGHTNING_WINDOW` / `TRAFFICABILITY` → `hold` with `enablingTool` and
   `restartDelayHours`/`resumeAfterTick`.
3. `!windowOpen` (due day passed) → `cancel`.
4. An unmet plow obligation on a paused follower planting
   (`plowObligationResumeDecision`) → `hold`.
5. `paused_operator` without `allowOperatorResume` → `hold`
   (`WORK_ORDER_PAUSED`).
6. Resume gates without observations → `hold`; unmet gates → `hold`.
7. `!operatorAvailable` → `hold` (`NO_OPERATOR`).
8. otherwise → `resume`.

The live callers found by grep:

- `src/farmbench/tools/registry/scheduler.ts` — `activate_work_order`,
  `get_work_order_resume`, `resume_work_order`, `get_night_resume_plan` via
  `resumeContextFor(state, order, seed)`. That context sets
  `allowOperatorResume: true`, `observed` from engine state, and
  `workWindow: workWindowGate(state, 'outdoor')`.
- `src/farmbench/engine/scheduler/index.ts#runScheduler` — the day-path
  `resumeWeatherPausedOrders` (line ~1854, no `allowOperatorResume`), and the
  machine-breakdown recovery loop (line ~1956, `allowOperatorResume: true`).
- `src/farmbench/engine/scheduler/index.ts#applyResumeDecisionPlan` — the Night
  auto-resume plan (~line 2483). Holds with `resumeAfterTick` are remembered and
  skipped until the clock reaches it.
- `src/farmbench/tools/registry/scheduler.ts#get_night_resume_plan` — read-only
  projection of the same plan.
- `src/farmbench/engine/scheduler/carry-over.ts#autoResumePlan` sorts paused
  orders by `(priority, age, id)` through `sortPausedOrdersForResume`.

## Probe evidence

- `runtime-probed (seeded tick)`,
  `probes/probe-night-bounds.seed1.out`:

```json
"nightAutoResume": {
  "weatherPause":  { "status": "active", "operatorId": "W-owner" },
  "operatorPause": { "status": "paused_operator", "pausedReason": "operator" }
}
```

  A weather pause resumes at Night when the window is open and an operator is
  available; an operator pause stays paused. The `W-owner` binding is re-created
  after `nightlyOperatorRelease` clears it.
- `runtime-probed (dispatcher)`,
  `probes/probe-orientation-conditions.seed1.out`: an unmet gate holds; clearing
  it lets a manual `resume_work_order` succeed and records
  `resumeTelemetry.resumeCount = 1`.

## Gaps found here

1. **The Night plan omits the cached work-window gate.** The `autoResumePlan`
   callback inside `createSchedulerSystem` (around line 2483) supplies
   `windowOpen`, `operatorAvailable` and `observed`, but not `workWindow`.
   Consequently the smoke/lightning/trafficability hold branch in
   `autoResumeDecision` can never fire on the automatic path, even though the
   documented state machine lists it. The day dispatch loop *does* pass
   `workWindow: workWindowGateForDispatch(...)`. Fix: build the Night context
   with `workWindow: workWindowGate(working, 'outdoor')` (or the Night-cached
   equivalent).
2. **Decision ordering differs from the doc.** The code checks the work-window
   hold *before* `!windowOpen`, while the doc says "past-cap or closed window
   cancels" first. A paused order past its due day in a smoke window reports
   `hold` rather than `cancel`. Align the ordering or the wording.
3. The Night plan passes `allowOperatorResume` as omitted (correct), while the
   tool `resumeContextFor` sets `allowOperatorResume: true`. That is consistent
   with "manual resume may lift an operator pause" but means
   `get_work_order_resume` (an advisory read) reports `allowed: true` for an
   operator pause. The wording "whether a paused work order can resume" is fine
   for a read, but it must not be mistaken for "will auto-resume".
