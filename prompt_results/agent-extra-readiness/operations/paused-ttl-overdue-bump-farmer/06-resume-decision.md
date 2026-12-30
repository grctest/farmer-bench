# 6. Resume decision — does `autoResumeDecision` enforce bounded rules?

**Verdict: works on the main paths, but two paths bypass or contradict it.**
`autoResumeDecision` encodes the cap, window-close, work-window, operator-pause,
gate and operator-availability rules, and the manual resume/activate, day
dispatch and Night passes call it. The repair-completion resume in
`machinery-system.ts` bypasses it entirely (F1), and the bootstrapped
`get_night_resume_plan` tool reports a different decision than the Night pass
for operator pauses (F3). The Night auto-resume pass also omits the cached
work-window gate (F8).

## What the design says

`lat.md/scheduler.md#Carry-over and resume` (lines 69–71): "`autoResumeDecision`
is the re-validation state machine: a closed window cancels, an operator pause
is never auto-resumed, and unmet gates hold the order until fresh conditions
are observed. Decision order matters: past-cap or closed window cancels,
operator pauses hold, smoke/lightning/trafficability hold with an enabling tool,
unmet gates or a missing operator hold, and only then does the order resume."

## What the code does

`src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` (lines 658–760)
checks, in order:

1. `isPastAutoCancelThreshold(daysPaused)` and pausable kind → `cancel`
   (`WEATHER_WINDOW_CLOSED`, `sunkCostCents: 0`);
2. `workWindow` in `SMOKE_RESTRICTED` / `LIGHTNING_WINDOW` / `TRAFFICABILITY` →
   `hold` with enabling tool and restart delay;
3. `!windowOpen` → `cancel`;
4. plow obligation → `hold`;
5. `paused_operator && allowOperatorResume !== true` → `hold`
   (`WORK_ORDER_PAUSED`);
6. missing observed conditions or unmet `resumeConditions` → `hold`
   (`FIELD_NOT_TRAFFICABLE`);
7. no operator → `hold` (`NO_OPERATOR`);
8. otherwise → `resume`.

Live callers:
- `src/farmbench/tools/registry/scheduler.ts` → `activate_work_order` (~412),
  `get_work_order_resume` (~1230), `resume_work_order` (~1393),
  `get_night_resume_plan` (~1505 via `autoResumePlan`).
- `src/farmbench/engine/scheduler/index.ts` → `applyResumeDecisionPlan` (~2270),
  the day auto-resume loops (~1854 and ~1956) and the Night plan (~2483).
- `src/farmbench/engine/scheduler/carry-over.ts#autoResumePlan` (~817).

## Probe evidence — `runtime-probed (dispatcher)`

`probes/probe-dispatcher-resume-loop.seed1.out`:

- `gateRead` with an impossible gate: `allowed: false, action: hold,
  decisionCode: FIELD_NOT_TRAFFICABLE, reason: "resume conditions are not met"`.
- `resume_work_order` returns the same hold (`FIELD_NOT_TRAFFICABLE`) without
  changing state.
- After `set_resume_conditions { action: clear }`: `allowed: true, action:
  resume`, and `resume_work_order` returns `OK` with status `active`, `pausedDay:
  null`, `pausedReason: null`, and `resumeTelemetry.resumeCount: 1`.

## Probe evidence — contradictions and bypasses

1. **Night plan tool vs Night pass** (`probes/probe-night-plan.seed1.out`):
   for a `paused_operator` order (`pausedReason: "storm warning"`) after clearing
   the gate, `get_night_resume_plan` returns `plannedResumes: 1` and
   `decision: { action: "resume" }`. The real Night pass holds operator pauses
   because its `autoResumePlan` callback omits `allowOperatorResume` (see
   `scheduler/index.ts` ~2483–2505). The read tool uses
   `resumeContextFor`, which sets `allowOperatorResume: true` and
   `operatorAvailable: true`. An agent planning from the tool is misled (F3).
2. **Night auto-resume ignores work window**
   (`probes/probe-night-workwindow.seed1.out`): with
   `workWindow.today.smokeIndex = 80`, `workWindowGate(state, 'outdoor')` returns
   `{ code: "SMOKE_RESTRICTED", restartDelayHours: 4 }`, yet a `paused_weather`
   order is `active` after the Night tick. The Night `autoResumePlan` context
   omits `workWindow`, so the hold branch is skipped (F8).
3. **Repair completion bypasses the state machine entirely** (F1): see stage 7.
   `machinery-system.ts#completeReadyRepairs` calls `resumeWorkOrder` directly
   for every persisted `repairResumeWorkOrderIds`, ignoring the TTL, the window,
   the operator-pause rule and all gates.

## Gaps found here

1. **Repair-completion resume bypass** (F1, High).
2. **`get_night_resume_plan` uses the manual context** (F3, Medium).
3. **Night auto-resume omits `workWindow`** (F8, Medium).
4. **Unmet gates are labelled `FIELD_NOT_TRAFFICABLE`** (F11, Low), so an agent
   may try to fix trafficability instead of the weather gate.
5. **Decision order differs from the doc**: the work-window hold is evaluated
   before the closed-window cancel, while the doc says "past-cap or closed
   window cancels" first. Not currently reachable for undated orders; keep the
   doc/code aligned when F2 adds due dates.

