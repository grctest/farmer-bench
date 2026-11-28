# Stage 4 — Lightning gating: does lightning probability close the window for harvest and crew safety?

Purpose: verify a lightning draw actually blocks work and carries a crew-safety signal. **Verdict: lightning is enforced for spray/harvest creation and paused orders; the 2 h restart delay is never scheduled.**

## Design intent

`lat.md/weather.md#Weather and climate#Work windows`:55 records the 0.06 base probability, summer doubling, and the `restartDelayHours: 2` tag; `lat.md/cli-and-operations.md#Human play`:33 covers the dispatch surface.

## Source verification

- `work-windows.ts:62-69,73-76` draws lightning on `weather.ops`, doubles the rate on days 120–260, and sets `restartDelayHours: 2` when true `[source-verified]`.
- `work-windows.ts:136-147,157-174` lightning forces `status:'closed'` and code `LIGHTNING_WINDOW` for all three operations; `workWindowAlerts` emits a high-severity "outdoor crews must pause" alert at `:246-254` `[source-verified]`.
- `carry-over.ts:535-553` holds paused orders on `LIGHTNING_WINDOW` with `restartDelayHours` `[source-verified]`.
- `tools/registry-work-orders.ts:415-424` applies the lightning gate only to spray/harvest creation `[source-verified]`.

## What works

A lightning day genuinely closes all three verdicts, emits a high-severity crew alert, refuses new spray/harvest orders and holds paused ones. The probability is seeded and seasonal.

## What is broken or missing for an AI agent

- **H2:** the 2 h delay is returned through `workWindowGate` (`work-windows.ts:191,199`) and echoed in tool results (`registry-work-orders.ts:432`, `scheduler.ts:1366`), but no timer or phase consumer resumes held work after 2 h. The number is advisory `[source-verified]`.
- **H1:** a new crew/outdoor order is not lightning-gated at creation `[source-verified]`.

## How to fix

Persist a `resumeAfter` stamp on held orders and consume it in `engine/labor-system.ts`; extend creation gating to outdoor/crew. See `findings-and-fixes.md` H2, H1.

## Evidence

All statements `[source-verified]` from current source. No `[runtime-probed]` evidence.
