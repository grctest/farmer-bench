# 08 — Evidence and settlement

## Question
Does a fixed `--seed 1` season show the TTL and bump bounds in settled work-order state, or are they advisory?

## Persona framing
AI agent pausing orders through breakdowns/operator gaps, counting nights to TTL, letting work go overdue, watching the nightly bump, then repairing and reactivating to test bounded resume.

## Probes executed in this run
- **runtime-probed:** `/workspace/.bun/bin/bun /tmp/opencode/probe-batch019.ts` — `createRun({seed:'1'})` → `get_action_capacity` → `pausedOrders` field, `get_work_order_resume` → `autoCancelPausedDays:21`.
- **runtime-probed:** `/workspace/.bun/bin/bun /tmp/opencode/probe-batch019b.ts` — `start_work_order` → `OK` (`WO-001`, `proposed`), `set_resume_conditions` → `OK` (`min_soil_temp:10`), `cancel_work_order` → `OK` (`cancelled`). `pause_work_order` returned `HARNESS_ERROR`, so no paused-order timing or repair/resume was observed.
- No 365-day TTL/bump replay was run; TTL/bump/bypass conclusions are source-verified with live-caller chains.

## Settlement summary
TTL and bump are live mechanics enforced in the Night pass. The bounded decision is bypassed by the Night inline cancels and generic tools, so the bounds are only partly authoritative. All findings cite current-source `path:symbol` pairs with live-caller chains.

## What remains unverified
No live model provider was invoked. No 21-day pause, overdue bump, or breakdown→repair→reactivate sequence was runtime-observed. Where a stage lists no probe, it is source-verified only.
