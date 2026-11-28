# 08 — Evidence and settlement

## Question
Does a fixed `--seed 1` season produce observable evidence that this slice holds, or is it cosmetic?

## Persona framing
AI agent playing a 365-day season through public tools with `--seed 1`, pausing orders, setting conditions, letting days pass, and probing bypasses.

## Probes executed in this run
- **runtime-probed:** `/workspace/.bun/bin/bun /tmp/opencode/probe-batch019.ts` — `createRun({seed:'1'})` → `get_action_capacity` → `pausedOrders`, reserve fields.
- **runtime-probed:** `/workspace/.bun/bin/bun /tmp/opencode/probe-batch019b.ts` — `start_work_order({operation:'till',fieldId:'F-001',acres:10})` → `OK` (`WO-001`, `proposed`); `set_resume_conditions` → `OK` with `min_soil_temp:10` persisted; `get_work_order_resume` → `OK` (`not_paused`); `cancel_work_order` → `OK` (`cancelled`). `pause_work_order` returned `HARNESS_ERROR` in this session, so no paused-order timing was observed.
- `invokeBatch([borrow_operating_line(5000), unknown_tool, borrow_operating_line(7777)])` → codes `VALIDATION_ERROR, UNKNOWN_TOOL`; third call skipped; live state hash unchanged after rollback.

## Settlement summary
Resume/cancel rules are live state transitions, but bounded decisions are not the only cancel path, so "bounded rules hold end-to-end" is not supported. All bypass findings cite current-source live-caller chains.

## What remains unverified
No live model provider was invoked. No 365-day replay was treated as evidence for this lens; no paused-order auto-resume timing was runtime-observed. Where a stage lists no probe, it is source-verified only.
