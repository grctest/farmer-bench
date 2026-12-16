# Stage 4 - Critical survival

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## What works

`src/farmbench/runner/dispatcher-transcript.ts#decisionCriticalPreview`
(dispatcher-transcript.ts:185-243) extracts, from the top level and from
`changes`:

- alerts with severity `high`/`critical` (first 8), with `alertsDropped` and
  `droppedAlertIds` (ids from records, 8 max) when more exist (208-221);
- deadlines (first 8) with `deadlinesDropped`/`droppedDeadlineIds` (222-228);
- `cashFlow` verbatim (229-231);
- herdCare rows with non-empty `due` (first 8) (232-241).

The block is attached as `critical` and also prefixed into `preview`, so a
decision-critical field survives even when the raw prefix would not contain it.
Ids of dropped criticals are kept, so an agent can still page them by id.

## What is broken or missing

- Only these four families are preserved: notices with enabling tools, work
  order deadlines (orders with `dueDay`/`pausedReason`), opportunities and
  finance/NAV fields are not extracted unless they happen to be in `cashFlow`.
- The `critical` JSON is string-sliced to `MAX_CRITICAL_RESULT_PREVIEW_CHARS`
  (1,200) before being concatenated (dispatcher-transcript.ts:262-269), so with
  many criticals the last records (and possibly the closing brace) are cut, leaving invalid JSON in the preview even though the structured `critical` field on the envelope is intact.
- `changedRecords` only understands arrays or `{added, changed}` objects
  (161-168); a `removedIds`-only change is invisible.

## Fix

- Add notices, work orders and finance to `decisionCriticalPreview`, cap each list before serializing (instead of slicing the joined string), and include `removedIds` in `changedRecords`.
