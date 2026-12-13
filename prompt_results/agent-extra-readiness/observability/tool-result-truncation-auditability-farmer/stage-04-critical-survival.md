# Stage 4 - Critical survival

Do critical alerts, deadlines and enabling tools survive truncation, and is the
loss flagged?

## Contract

`lat.md/runner-internals.md#Turn transcripts`: the bounded payload preserves
decision-critical fields. `lat.md/providers.md#Prompt module`: critical
deadlines and alerts are fronted in tool previews.

## What the source shows (verified)

`decisionCriticalPreview` (`src/farmbench/runner/dispatcher-transcript.ts:192-250`):

- Recognises `alerts`/`deadlines` at the top level and under `changes`
  (`:206-213`, `changedRecords` handles plain arrays and `{added, changed}`).
- Keeps high/critical alerts (max 8) and all deadlines (max 8), with dropped
  counts and up to 8 dropped ids (`:214-235`).
- Keeps `cashFlow` and herd-care entries with due work (max 8) (`:236-248`).
- Enabling tools survive because they are fields of the retained alert/deadline
  records; `criticalRecordIds` lists dropped ids (`:183-190`).

## Defects

- **TR-02 (Low)** - the `critical` slice is not size-bounded: up to 8 full alert
  objects (with their `data`), 8 deadlines, 8 herd-care entries, cash flow and
  dropped ids are included verbatim, with no second `estimateJsonBytes` check.
  The returned "bounded" envelope can therefore still exceed the 512 KiB cap.
- **TR-03 (Low)** - preservation is severity-biased: only `high`/`critical`
  alerts are retained (`:215-221`). A `medium` alert that carries the only
  `enablingTool` or a `deadlineDay` not mirrored in the deadlines array is
  dropped with no count or id (only the generic `truncated` marker).

## Verdict

**Critical alerts, deadlines and their enabling tools survive up to the 8-item caps; the rest is flagged by count/id, except medium-severity alerts.**
