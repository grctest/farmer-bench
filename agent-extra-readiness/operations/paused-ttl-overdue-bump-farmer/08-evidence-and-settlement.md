# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed 365-day year show the TTL and bump bounds in settled work-order state, or are they advisory?

## Intended contract (docs)

`lat.md/simulation.md#Simulation core` and `lat.md/scoring.md#Scoring and benchmark` promise a seeded, invariant-checked 365-day year with settled work-order state. `lat.md/scheduler.md#Carry-over and resume` (line 41) promises that the bounds are enforced by the scheduler, not merely reported. `lat.md/tool-plumbing.md` and `lat.md/runner-scripts.md` describe the public dispatcher/scripted surfaces that exercise the same tools.

## What works

- The fixed-seed year completes and the bounds leave real traces. Probe `probe-ops13c.ts` season (`createRun({seed:'1'})` → `createSession` → `invokeTool('end_phase'/'end_day')` ×1460, two seeded orders): `ticks: 1460`, `firstFail: null`, final clock day 1 / 1460 ticks.
  - Paused order A (`paused_operator`, `pausedDay:1`): `firstCancel: {tick:86, day:23, reason:'stale_paused_order'}`, final status `cancelled` — the TTL reached settled work-order state.
  - Overdue order B (`queued`, `dueDay:-2`): settled `complete` with `priority:2`, `overdueBumps:2`, and two persisting `OVERDUE_ORDER` notices ("priority raised") — the bump reached settled state and achieved its visibility purpose.
- The dedicated night-by-night probe (`probe-ops13.ts`) independently confirms the cap and both horizons in state: priority holds at 7 after night 7, overdue cancel fires at 22 days with an `OVERDUE_ORDER` notice, and the TTL cancels at age 21.
- No live model provider was invoked; all results came from the deterministic dispatcher/CLI surface.

## What is broken or missing for an AI agent

- **The most important bound is advisory.** The `autoResumeDecision` cancel path's 21-day cap is computed at night but never applied (stage 6); a weather pause can exceed the cap and complete (stage 3), and `get_work_order_resume` returns `cancel` while leaving state untouched. In the season, the only TTL that settled was the operator `stale_paused_order` path, which bypasses the documented decision.
- **The cap/horizon are often unreachable in a normal season.** In the same 365-day run, B dispatched after 2 bumps, so neither `OVERDUE_BUMP_CAP = 7` nor the 22-day overdue cancel was exercised by settled state. The bounds are observable in a targeted night probe, not reliably in a profit-seeking playthrough.
- **Settled evidence is only visible through the raw tool.** Cancelled orders are filtered from `buildObservation` (`observe.ts:1584`); the agent must call `get_work_orders` to audit why work disappeared, and `OVERDUE_ORDER` notices are capped in the briefing.

## Fix

1. Apply the decision's cancel/resume actions in the mutating night path (stages 3 and 6), then add a golden-style `--seed 1` assertion that a seeded never-dispatching overdue order shows exactly `OVERDUE_BUMP_CAP` bumps and an `overdue_window_closed` cancel in final work-order state.
2. Publish a bounded terminal-order slice (id, status, reason, cancel day) so a settled cancel remains inspectable in the briefing.
3. Add `pausedDay`, `overdueBumps`, and `daysUntilTtl`/`bumpsRemaining` to the observation (stages 1/4) so the bounds are visible before they fire, not only afterwards.

## Evidence citations

`src/farmbench/engine/scheduler/index.ts:1014-1125`; `src/farmbench/engine/observe.ts:1584`; `src/farmbench/engine/tick.ts#runTick:92`; `src/farmbench/runner/dispatcher.ts#invokeTool`; `lat.md/simulation.md#Simulation core`; `lat.md/scheduler.md#Carry-over and resume:41`; `lat.md/scoring.md#Scoring and benchmark`; `--seed 1` probes `probe-ops13c.ts` (`season`), `probe-ops13.ts` (`overdueBump`, `overdueCancel`, `ttlBoundaryOperator`).
