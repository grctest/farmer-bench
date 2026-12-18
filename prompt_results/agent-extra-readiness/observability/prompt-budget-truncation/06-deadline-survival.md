# Stage 6 - Deadline survival

## What this stage must prove

After every trim and the floor cut, the final prompt still names the approaching deadline
and the tool that resolves it. The contract is
`lat.md/providers.md#Agent observability` and the deadline assembly in
`src/farmbench/engine/observe.ts#buildObservation`.

## Where deadlines come from

`src/farmbench/engine/observe-views.ts` assembles `observation.deadlines`
(observe-views.ts:5120-5150):

- obligations and scheduled items within `NEAR_TERM_DEADLINE_DAYS` = 3 (observe-views.ts:33)
  via `src/farmbench/engine/observe-alerts.ts#obligationDeadline` and
  `#scheduledDeadline` (observe-alerts.ts:546-572);
- named deadlines within `NAMED_DEADLINE_HORIZON_DAYS` = 60
  (`#namedDeadlines`, observe-views.ts:5109-5119; observe-alerts.ts:295, 590+);
- the synthesized December 10 RMA cutoff (observe-views.ts:5130-5147).

The list is sorted by `daysUntil` ascending, then id (observe-views.ts:5148-5150). Each row
carries `id`, `kind`, `dueYearIndex`, `dueDay`, `daysUntil`, `amountCents` and an optional
validated `enablingTool` (observe-alerts.ts:596-624).

## What works

- Deadlines are not one of the prompt trim steps: they survive the whole `trimSteps` loop.
- The alert step floors deadline-bearing alerts: after the 25 ranked alerts it appends up
  to 8 more with `deadlineDay !== undefined` (`MAX_PROMPT_DEADLINE_ALERT_FLOOR`,
  prompt.ts:225, 709-746), so the alert cap cannot alone drop the only due date carried by
  an alert.
- The floor cut preserves the nearest deadlines: `truncatePromptToFloor` includes
  `deadlines: observation.deadlines.slice(0, 8)` from the full sorted list
  (prompt.ts:464-471), plus `nearestDeadlines` from dropped alerts with a `deadlineDay`
  (prompt.ts:429-440).
- Enabling tools on deadline rows are validated against the installed provider-visible
  registry (`src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReference`;
  observe-alerts.ts:612-624), so a deadline cannot name a phantom remedy.

## What is broken or missing for an AI agent

1. **Deadline losses past the eighth row are silent** (`PBT-12`). The floor payload keeps
   only the 8 nearest of the full `deadlines` list. A late-season day can have far more
   than 8 (obligations + scheduled items + 60-day named deadlines + the RMA cutoff). The
   window records `droppedDeadlineAlertIds` for alerts only (capped at 8,
   prompt.ts:229-230, 739-743); a deadline row cut by the floor is recorded nowhere, and a
   deadline-bearing alert past the 8-alert floor is recorded only up to 8 ids while
   `criticalAlertsDropped` has no deadline counterpart.
2. **Notice-carried deadlines are not protected** (`PBT-01`, `PBT-02`). Notices carry a
   `date` and an enabling tool but no `deadlineDay`; they are cut first by id order and are
   absent from the floor payload. A scheduled mirror often duplicates a notice deadline into
   `deadlines` (`lat.md/tools.md#Observations`: `recordNightNotice` mirrors each into a
   non-payable scheduled row), but that mirror is not universal - notices without a
   scheduled row exist (for example `MACHINE_DELIVERED`, `CALIBRATION_STATUS`,
   `SALE_REQUIRES_LIEN_RELEASE` in `NOTICE_TOOL_BY_CODE`, observe-alerts.ts:4406-4446).
3. **Reduced observability can remove the alert that carries the deadline** (`PBT-04`,
   `PBT-14`). At `delayed`, alerts with a future `expiresAtTick` are filtered
   (observability.ts:226-230). At `missing`, notices/fields/herds/work orders are dropped 20%
   per id (observability.ts:242-274); the alert-accountability field
   (`PromptWindow.unobservableCriticalAlerts`) is computed (prompt.ts:545-561) but never
   recorded (session.ts:524-557; `TranscriptEntry`, session.ts:89-150).
4. **A deadline cannot wake a sleeping agent** (`PBT-18`). Multi-day sleep interrupts only
   for `src/farmbench/engine/realism/zone-observation.ts#criticalWakeAlerts`
   (zone-observation.ts:102-117), consumed by
   `src/farmbench/runner/phase-controller.ts#criticalAlertIds` (phase-controller.ts:61).
   That set is zone/pen/withdrawal only; a deadline-bearing alert trimmed from the prompt
   does not wake the sleep. This is documented behavior (`lat.md/simulation.md#Sleep and
   multi-day advance`) but it is exactly the failure mode a trimmed deadline creates.

## How to fix

- Record every lost deadline in one bounded field, e.g.
  `lostDeadlines: [{id, dueDay, enablingTool, cause: 'alert-cap'|'floor-cut'|'observability'}]`
  with an explicit count, and include deadline rows in `unobservableCriticalAlerts`
  (`PBT-12`, `PBT-04`).
- Add notice deadlines (parsed `date`, enabling tool) to the floor payload or mirror every
  deadline-bearing notice into `deadlines` (`PBT-01`, `PBT-02`).
- Decide whether a near-term deadline should interrupt sleep; if not, say so in the prompt
  line so the agent knows sleep is unsafe near a due date (`PBT-18`).

## Evidence

Source-verified: observe-views.ts:33, 5109-5150; observe-alerts.ts:295, 546-624,
4406-4446; prompt.ts:225-230, 429-440, 464-471, 709-746; observability.ts:213-274;
session.ts:89-150, 524-557; zone-observation.ts:102-117; phase-controller.ts:61.
Live caller chain: `engine/observe.ts#buildObservation` → `providers/prompt.ts#buildDayPrompt`
→ `providers/session.ts#runProviderDay`. No runtime probe was run.
