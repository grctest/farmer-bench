# Stage 3 — Work orders and labor (v4)

## Intended behavior

`lat.md/scheduler.md` and `prompts/04-solo-diy-farmer.md` §3.3 require a solo operator to start/activate work orders with only `W-owner`, satisfy qualification gates, and have visible round budgets and reflection semantics.

## Current state

**Works (source-verified, runtime not re-probed).** `maybeActivateCropWorkOrder` (`src/farmbench/tools/registry-work-orders.ts`) binds `W-owner` and a machine or queues instead of phantom-charging; active-loop re-checks of `operatorQualifiedForOperation` pause injured-invalid orders with `paused_owner_injury` (`src/farmbench/engine/scheduler/index.ts:346-380`, S7 fixed). Dispatcher envelopes expose `roundsUsed`/`roundsLeft`/`phaseClosing` and `ROUND_BUDGET_LOW` advisories; the auto-close on round exhaustion is no longer silent (S5 fixed). Rejected read-only reflection calls are exempt from round charging (`src/farmbench/runner/dispatcher.ts:640-641`, N1 fixed). `get_action_capacity` now also reports owner hours (NEW-2 fixed via `registry/scheduler.ts:222`).

**Broken/missing.** NEW-3 (still-open): `get_observation` omits the `rounds` option even though dispatcher envelopes carry it. The auto-close still occurs on the successful call that exhausts the budget (documented, not a hard block).

## Fix

Pass rounds telemetry into `get_observation`; optionally surface the auto-close reason in the envelope (already partly exposed via `phaseClosing`).

## Verdict

Solo work execution is complete and honest; only the tool-level rounds readout is missing.
