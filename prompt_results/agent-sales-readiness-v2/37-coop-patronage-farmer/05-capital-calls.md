# Stage 5 — Capital calls

Question: does `settleDueCoopCapitalCalls` remove real cash on the due date?

## What works

- **source-verified** It selects due `coop_capital_call` scheduled items for the current year/day and returns unchanged if there is no co-op (`src/farmbench/engine/coop-system.ts:346-360`).
- **source-verified** With sufficient cash it posts the call: cash is debited and `coop_equity` credited, the scheduled item is cleared and a notice is emitted (`coop-system.ts:420-470`).
- **source-verified** With insufficient cash it defers the call seven days, persists a per-call deferral count, and after `COOP_CALL_DEFERRAL_CAP` (3) stops deferring and reports the still-owed amount with `enablingTool coop_capital_call` (`coop-system.ts:365-420`).
- **source-verified** It runs in the Night sweep before the failure escalation (`lending-night.ts:112-120`).

## What is broken

- **source-verified** A deferred call is a modified scheduled item, so `get_upcoming_obligations` shows the shifted date but the agent has no explicit "deferrals used" readout except the notice text.
- **source-verified** After the cap the call still sits scheduled and can be paid or deferred only by the member tool; the described default escalation needs a `coop_call_default:<year>:<id>` marker. Where that marker is written should be verified against `settleOverdueCoopCalls` (the next pass), otherwise the engine failure branch never fires.

Fix: expose deferral counts in the call status and confirm the default marker writer in `settleOverdueCoopCalls`.
