# Stage 5 — Trim steps

## Question

Do the `trimSteps` cuts (notices, alerts, transcript, postings, events, yesterday) run in a sensible order, and do they preserve decision-critical content?

## Intended contract (docs)

`lat.md/providers.md#Prompt module` (37–41) states the observed budget policy: "notices/alerts to the last 25, the transcript to the last five … postings/events to the last 25 … drops yesterday", and that the 200-name tool line plus 5-entry transcript "keep the richer observation inside the default 12k-character window". `lat.md/tools.md#Observations` (19–25) requires alerts (including proposed-order and machine-breakdown recovery alerts) and deadlines to reach the agent. `lat.md/runner-internals.md#Turn transcripts` (7–11) describes bounded tool payloads.

## What works

- The six trim steps are applied in the documented, deterministic order at `src/farmbench/providers/prompt.ts#buildDayPrompt:312-379`: `notices` (316–318, `slice(-25)`), `alerts` (321–326, `slice(-25)`), `transcript` (328–343, `slice(-5)`), `postings` (345–356, `slice(-25)`), `events` (358–369, `slice(-25)`), `yesterday` (371–378, deleted). The loop (381–388) stops as soon as the prompt fits and appends each applied step name to `window.trimmedSections`.
- Steps that have nothing to cut return `null` and are not reported: on the seed-1 busy day the observed sequence was `[notices, alerts, events, yesterday]`; `transcript` and `postings` correctly no-oped.
- Deadlines are never a trim step, so all four seed-1 day-340 deadline ids survive every trim (Stage 6).
- Notice volume is already capped upstream at `MAX_OBSERVED_NOTICES = 100` (`src/farmbench/engine/observe.ts:42`, slice at 1006–1007), so the prompt's 25-notice cut is a second, tighter bound rather than the only one.

## What is broken or missing for an AI agent

- **Critical wrong-tail bug in the `alerts` step.** `buildObservation` sorts `allAlerts` by `alertPriority` ascending (`observe.ts:936-973`), where `high→0, medium→1, low→2, none→3` (`#alertPriority:2182-2187`). The trim then keeps `value.alerts.slice(-25)` — the *last* 25, i.e. the **lowest-priority** alerts. Fixed-seed proof (`--seed 1`, day 340, 31 alerts, high alert at index 0, high marker only in the alert not in day events/yesterday):
  - budget 14,500 → `overflow:false`, `trimmedSections:['alerts','events']`, `highAlertInPrompt:false`, `lowAlertInPrompt:true` — the day is delivered but the high-severity alert is gone and low-priority noise remains;
  - control budget 16,000 → no trims, `highAlertInPrompt:true`.
  - The same cut on a 40-alert busy day removed the high alert at every budget 3,000–12,000.
- The bug is inconsistent by alert source: `cashFlowAlerts` are appended *after* the sorted list (`observe.ts:1338`), so a `high` finance alert (e.g. `cash_flow:payable_wall`) lands at the end and **survives** `slice(-25)` (probe: present at all budgets). Whether a critical alert survives therefore depends on which subsystem produced it, not on severity.
- `trimmedSections:['alerts']` does not say that a `high` alert was removed; the window looks like a routine size cut. An agent reading the window cannot detect the loss.
- The `alerts` slice is also cut before the transcript/postings/events steps, so a high alert can be discarded even when trimming only one *later* section would have brought the prompt under budget.

## Fix

1. Replace `value.alerts.slice(-25)` with a severity-preserving cut: keep every `high` and `medium` alert, then fill the remaining slots with the newest remaining alerts; make the ordering explicit in `buildObservation` (e.g. sort by `-alertPriority` so the important ones are at the tail if `slice(-25)` is retained).
2. Record the dropped alert ids/severities in `PromptWindow` and emit a `fallback`/warning through the result evidence when a `high` alert is trimmed.
3. Apply trims by size contribution (largest low-value section first) rather than a fixed order, and add a regression test asserting a `high` alert survives when >25 alerts force a trim.

## Evidence citations

`src/farmbench/providers/prompt.ts#buildDayPrompt:312-379` (trim steps and loop); `src/farmbench/engine/observe.ts#allAlerts:936-973`, `#alerts:1338-1339`, `#alertPriority:2182-2187`, `MAX_OBSERVED_NOTICES:42`; seed-1 probe fields `nonOverflow.trimmedSections:['alerts','events']`, `nonOverflow.highAlertInPrompt:false`, `nonOverflow.lowAlertInPrompt:true`; isolated probe `tuned_14500{overflow:false, trimmedSections:['alerts','events'], highAlertInPrompt:false, lowAlertInPrompt:true}` vs `tuned_16000{trimmedSections:[], highAlertInPrompt:true}`; finance-source contrast probe `highAlertIndexInAlerts:30`, `highFinanceAlertInPrompt:true` at all budgets.
