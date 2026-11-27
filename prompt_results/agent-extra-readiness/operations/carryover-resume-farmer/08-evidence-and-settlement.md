# 08 — Evidence and settlement

## Question
Does a fixed `--seed 1` season produce observable evidence that this slice holds, or is it cosmetic?

## Persona framing
AI agent playing a 365-day season through public tools with `--seed 1`, pausing orders, setting resume conditions and letting days pass to observe bounded auto-resume/auto-cancel and to probe bypasses.

## Probes actually executed
- No dispatcher probe was executed for this prompt; all findings are source-verified with live-caller chains (see 02/07). A paused-order session was not constructed, so no claim of observed auto-resume timing is made.
- A `--seed 1` `get_action_capacity` probe (shared session harness) confirmed the tool exposes `pausedOrders` with `pausedDay`/`predictedClearTick` on day 1 (empty for a fresh farm).

## Settlement summary
Resume/cancel rules are live state transitions, but bounded decisions are not the only cancel path, so end-to-end 'bounded rules hold' is not fully supported.

## What remains unverified
No live model provider was invoked (no operator authorization). No full 365-day `--driver scripted_farm_year` replay was treated as evidence for this narrow lens; stage conclusions rest on the cited live-caller chains and the probes listed above. Where no probe is listed for a stage, that stage is source-verified only.
