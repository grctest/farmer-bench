# The qualification-daylight-gate farmer

Audit lens: only qualified, non-fatigued operators within daylight bind orders. Narrow systems slice, not a whole-farm profitability audit.

## Overall verdict

**Partially functional.**

Operator qualification and fatigue are enforced at every binding path inspected: queued dispatch, weather-pause resume, repaired-machine resume, manual `resume_work_order`/`activate_work_order`, and the Night resume plan (`src/farmbench/engine/scheduler/index.ts:278-380`, `788-884`, `1186-1260`, `1617-1635`, `1715-1739`; `src/farmbench/tools/registry/scheduler.ts:1350-1368`). An active order whose bound hand becomes exhausted, injured or ill is paused rather than worked (`src/farmbench/engine/scheduler/index.ts:788-824`).

Daylight is enforced one level up: phase capacity converts the phase window into daylight-overlapping field hours, and queued dispatch, active progress and weather-pause resume all collapse when those hours are zero (`src/farmbench/engine/scheduler/capacity.ts:460-469`, `724-739`; `src/farmbench/engine/scheduler/index.ts:1011-1024`, `1115`, `1537`). There is no per-operator daylight predicate, but the capacity gate is the real constraint.

Gaps:

- The Night carry-over resume plan (`applyResumeDecisionPlan`) does not pass a work-window/daylight gate, so a daylight-only order can auto-resume and rebind an operator at Night.
- `operatorQualifiedForOperation` does not check retired/deceased owners although `lat.md/scheduler.md` says it does.

## Enhancement pass

Verdict unchanged: **Partially functional -> Partially functional**. Re-verified against current source: 2 confirmed, 1 corrected (F14-2: Medium -> Low), 0 invalidated, 1 new (NEW-01). Details in [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Technical result

- Exposed: yes - capacity daylight hours, worker fatigue/injury/illness and bound-operator state are observable.
- Reachable: yes - all gates are in registered tools and the scheduler system.
- Executed: yes for qualification/fatigue; daylight at capacity level.
- Effective: yes - orders stay queued or pause, they are not bound to illegal operators.
- Observable/recoverable: yes, with an overstated `plannedResumes` counter.
- Settled/durable: yes, work-order status and operator bindings persist.
- Repeatable/economical: not re-probed at runtime.

## Economic result

**Not re-probed.** No seed-42 365-day run was executed (runtime not re-probed). The gates prevent illegal work but this audit cannot measure the profit effect. The published scripted-year baseline is unprofitable on seeds 1-3 (`README.md:3`).

## Stage index

| Stage | Document | Status |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Functional |
| 2 Qualification gate | [stage-2-qualification-gate.md](stage-2-qualification-gate.md) | Functional |
| 3 Fatigue gate | [stage-3-fatigue-gate.md](stage-3-fatigue-gate.md) | Functional |
| 4 Daylight gate | [stage-4-daylight-gate.md](stage-4-daylight-gate.md) | Partially functional |
| 5 Queue selection | [stage-5-queue-selection.md](stage-5-queue-selection.md) | Functional |
| 6 System wiring | [stage-6-system-wiring.md](stage-6-system-wiring.md) | Functional |
| 7 Negative probe | [stage-7-negative-probe.md](stage-7-negative-probe.md) | Functional |
| 8 Evidence and settlement | [stage-8-evidence-settlement.md](stage-8-evidence-settlement.md) | Partially functional |

## Other documents

- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime **not re-probed**.
