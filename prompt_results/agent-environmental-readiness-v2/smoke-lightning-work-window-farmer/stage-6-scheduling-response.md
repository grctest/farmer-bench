# Stage 6 — Scheduling response: can blocked work be rescheduled and settle on reopening?

Purpose: trace what a paused work order does while the window is closed and when it settles. **Verdict: holds are real, but the agronomic cancel preempts them and no timer resumes after the delay.**

## Design intent

`lat.md/scheduler#Work scheduling` and `lat.md/tool-domains.md#Work-order tools`:41 describe paused-order management; `lat.md/weather.md#Weather and climate#Work windows`:55 describes canonical codes and enabling tools used for rescheduling.

## Source verification

- `carry-over.ts:502-590` `autoResumeDecision` orders outcomes: 21-day cap → `WEATHER_WINDOW_CLOSED`, closed agronomic window → `WEATHER_WINDOW_CLOSED`, smoke/lightning/trafficability → hold, operator pause → hold, gates/operator → hold, else resume `[source-verified]`.
- `carry-over.ts:600-642` `applyResumeCancel` books the sunk cost to `losses`/`cash` and emits a `WEATHER_WINDOW_CLOSED` notice `[source-verified]`.
- `carry-over.ts:645-653` `autoResumePlan` produces a per-order resume/hold/cancel plan; `tools/registry/scheduler.ts:1354-1370` exposes it with gate and alerts `[source-verified]`.
- `carry-over.ts:463,491,552` carries `restartDelayHours` only as decision data `[source-verified]`.

## What works

Paused orders are re-validated every Night with the cached window; smoke/lightning closures hold them with an enabling tool; cancellations book sunk costs and emit agent-visible notices; the plan is readable before the agent acts.

## What is broken or missing for an AI agent

- **M3:** the `!context.windowOpen` cancel at `:527-534` precedes the smoke hold at `:535-553`, with no replanning hint in the cancel result `[source-verified]`.
- **H2:** no `resumeAfter` stamp or consumer exists, so "restart in 2 h" does not happen automatically `[source-verified]`.
- **H1:** a rescheduled order re-created as an outdoor/crew order is not gated at creation `[source-verified]`.

## How to fix

Reorder the hold before the agronomic cancel or add a replanning hint; persist and consume `resumeAfter`; gate re-created outdoor orders. See `findings-and-fixes.md` M3, H2, H1.

## Evidence

All statements `[source-verified]` from current source. No `[runtime-probed]` evidence.
