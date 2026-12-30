# 05 — Trim steps

## Scope

Trace each `trimSteps` cut — notices, alerts, transcript, postings, events,
yesterday — in order, and report what each cut keeps
(`prompts/.../12-prompt-budget-truncation-farmer.md` §3.5;
`lat.md/providers.md#Prompt module`).

## What the contract says

- "Today's transcript is bounded to the last five entries"; "the prompt-side
  notice cap keeps the newest 25"; "`buildDayPrompt` keeps the highest-severity
  alerts, deduplicates by id and reports dropped counts; enabling tools lead the
  200-name slice"; "the alerts step floors 8 deadline-bearing alerts and the
  window records dropped deadline ids"
  (`lat.md/providers.md#Agent observability`, `#Prompt module`).

## What works

The trim ladder in `src/farmbench/providers/prompt.ts:723-894` is applied in
this exact order, stopping as soon as the rendered prompt fits:

| # | Step | Cut | Probe evidence |
|---|---|---|---|
| 1 | `notices` | `slice(-25)` when > 25 | `probe-04` (`notices` applied) |
| 2 | `alerts` | ranked 25 + ≤ 8 deadline-bearing floor; records `alertsDropped`, `criticalAlertsDropped`, `droppedCriticalAlertIds`, `droppedDeadlineAlertIds` | `probe-04` (`alertsDropped: 35`, `criticalAlertsDropped: 0`) |
| 3 | `transcript` | observation activity transcript → last 5 | source-verified |
| 4 | `postings` | last 25 | source-verified |
| 5 | `events` | last 25 | source-verified |
| 6 | `infrastructure` | section removed | `probe-04`/`05` |
| 7 | `externalities` | section removed | `probe-04`/`05` |
| 8 | `activity` | postings/events → last 5 | source-verified |
| 9 | `tool-transcript` | today's transcript limit → 2 | `probe-04`/`05` |
| 10 | `opportunities` | cleared unless `preserveDecisionSections` | `probe-04`/`05` |
| 11 | `weather` | removed | `probe-04`/`05` |
| 12 | `reputation` | cleared | `probe-04`/`05` |
| 13 | `yesterday` | removed | `probe-04`/`05` |
| 14 | `truncatePromptToFloor` | char-level cut + marker + critical JSON | `probe-04`/`05`/`07` (`truncated: true`) |

The `notices`/`alerts` steps only fire when their counts exceed the caps; the
remaining steps fire regardless of whether they are the actual cause of the
overflow (they simply remove a whole section once the prompt is still too
large).

## What is broken or missing for an agent

- **The `notices` step keeps the last 25 by id, not the actionable-first 25.**
  The engine's observation notice slice is actionable-first
  (`MAX_OBSERVED_NOTICES = 100`, pond priority first; `observe-views.ts:7783-7797`),
  then sorted by id. `prompt.ts` then does `value.notices.slice(-25)` on that
  sorted list. In `probe-04` (50 actionable `N-*` + 50 passive `P-*`), the
  engine keeps all 100; the prompt keeps the last 25 → `P-025…P-049` only
  (`actionableInLast25: 0`, `passiveInLast25: 25`), dropping every actionable
  notice. `lat.md/providers.md#Prompt module` even
  describes this as "the newest 25", which is not the same as the highest ids
  once the engine sorts by id.
- **The alerts step's deadline floor is capped at 8** (`MAX_PROMPT_DEADLINE_ALERT_FLOOR
  = 8`, `prompt.ts:231`). With > 33 ranked alerts the floor cannot retain more
  than 8 deadline-bearing alerts; ids are recorded in `droppedDeadlineAlertIds`
  but the alerts themselves are gone.
- **The final floor cut is not a named step** (`trimmedSections` never contains
  `floor`/`truncatePromptToFloor`; only `truncated: true`). The prompt's
  requirement that `window.trimmedSections` report exactly what was cut is
  therefore violated for the largest cut of all.
- **`promptWindowEvidence` drops several window fields** (F7):
  `droppedCriticalEnablingToolsTotal`, `droppedDeadlineAlertIdsTotal`,
  `droppedCriticalAlertIdsTotal`, `unobservableCriticalAlerts`,
  `promptContentHash` never reach the persisted provider turn.

## Evidence

- `source-verified`: `src/farmbench/providers/prompt.ts` lines 723-1000;
  `src/farmbench/engine/observe-views.ts#MAX_OBSERVED_NOTICES` (line 138) and
  notice slice (lines 7783-7797);
  `src/farmbench/providers/session.ts#promptWindowEvidence` (line 533).
- `runtime-probed-seed1`: `probes/probe-04-busy-day-trims.seed1.ts` /
  `.seed1.out`.
- `time-injected-seed1-state`: `probes/probe-05-deadline-survival.seed1.ts` /
  `.seed1.out`.
- Finding references: F3 (notice slice), F4 (floor not in trimmedSections), F7
  (dropped evidence fields).

