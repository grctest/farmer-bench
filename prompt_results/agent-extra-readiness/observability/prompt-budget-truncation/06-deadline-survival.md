# Stage 6 — Deadline survival

## Question

Does the only approaching deadline still appear in the final prompt text after trimming?

## Intended contract (docs)

`lat.md/tools.md#Observations` (19–25) requires deadlines including state-backed contract, insurance, certification, lease and compliance dates on a 60-day horizon, plus `pendingInputs` due dates; `lat.md/simulation.md#Absolute day and horizons` (31–35) says horizons/deadlines rely on `absoluteRunDay`; `lat.md/scheduler.md#Carry-over and resume` (37–41) and `lat.md/finance.md#Obligations, tax, and bankruptcy` (31–35) describe the deadlines that must stay visible.

## What works

- `buildObservation` builds `deadlines` from obligations and scheduled items within `NEAR_TERM_DEADLINE_DAYS = 3`, named state-backed deadlines within `NAMED_DEADLINE_HORIZON_DAYS = 60`, plus the RMA Dec-10 cutoff, sorted by `daysUntil` ascending (`observe.ts#deadlines:975-1005`, constants at 48–51). `DeadlineObservation` carries an `enablingTool` when one applies (336–345).
- On a real `--seed 1` day-340 observation there are 4 deadlines, each with an enabling tool: `insurance:rma:dec10_cutoff` → `report_crop_loss` (daysUntil 4), `tax:estimated:0:360` → `pay_estimated_tax` (20), `tax:annual:0` → `file_tax_return` (25), `lease_rent:…` → `get_upcoming_obligations` (26).
- Deadlines are **not** one of the six trim steps. In the crafted busy day, all four deadline ids were found in the final prompt text at every tested budget (3,000–12,000) even though notices/alerts/events/yesterday were cut. So trimming itself is lossless for deadlines.
- `DeadlineObservation` is also part of `ObservationDelta.changes.deadlines` (`observe.ts:653-660, 1427`), so changes are replayable.

## What is broken or missing for an AI agent

- Deadline survival is incidental, not guaranteed. There is no protected-slice assertion: if a future trim step is added for another high-volume field, or if an overflow abort occurs, deadlines disappear from what the agent receives. In the busy-day probe `overflow:true` at every budget, so although the four ids were present in the *assembled* prompt, `runProviderDay` never delivered that prompt (Stage 4).
- `window.trimmedSections` has no `deadlines` entry (neither 'kept' nor 'dropped'), so the report/timeline cannot state that deadlines were preserved. The guarantee is invisible even when it holds.
- The `insurance:rma:dec10_cutoff` deadline is unconditionally injected every day with `enablingTool:'report_crop_loss'` (`observe.ts:989-1002`) regardless of whether any crop policy exists; on a policy-free seed-1 farm this is a decision-irrelevant deadline that still occupies the protected-ish tail of the prompt. Agents may be nudged toward a tool that cannot pay out.
- Deadline `amountCents`/`dueDay` come from state obligations and scheduled items, but the prompt carries them only inside one JSON string; there is no rendered "due date" line in the protocol scaffold, so a text-only agent must parse the observation body to notice them.

## Fix

1. Add a `decisionCritical` field to `PromptWindow` recording which deadline ids and enabling tools survived, and a regression test that asserts it is non-empty after every trim configuration.
2. Make the Dec-10 cutoff conditional on an active crop insurance policy (or mark it informational) so the deadline slice stays decision-relevant.
3. Render a short `Deadlines:` line in the prompt scaffold (e.g. `id | dueDay | amountCents | enablingTool`) outside the trimmed body, mirroring the `Available tools:` treatment.
4. On `context_overflow`, deliver the deadline slice with the diagnostic rather than dropping it silently (see Stage 4).

## Evidence citations

`src/farmbench/engine/observe.ts#buildObservation:975-1005`, `#DeadlineObservation:335-345`, `NEAR_TERM_DEADLINE_DAYS:48`, `NAMED_DEADLINE_HORIZON_DAYS:51`, `#observationDelta:1427`; `src/farmbench/providers/prompt.ts#buildDayPrompt:312-379`, `#PromptWindow:45-60`; seed-1 probe fields `busy.deadlinesWithEnablingTool` (4 entries), `busyWindows[*].deadlineIdsInPrompt` (all 4 at every budget), `realisticLate.deadlines:4`.
