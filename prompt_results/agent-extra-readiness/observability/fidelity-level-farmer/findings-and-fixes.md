# Findings and fixes — fidelity-level-farmer

**Lens:** Do full/noisy/delayed/missing views change only what the model sees?
**Verdict:** PASS — view-only with two Low structural risks.
**Finding count:** 2 open (2 Low)
Severity order: High > Medium > Low. Every finding cites a file/symbol pair with its live-caller chain, a fixed-seed `--seed 1` dispatcher/observation probe, or both.

## F1 (Low) — Delayed level notice filter is year-blind

`src/farmbench/runner/observability.ts#applyObservability` (216–218) filters notices with `notice.day < observation.date.runDay` but ignores `notice.yearIndex`. A future-year notice could pass the filter when its day number is smaller than the current run day. The `--seed 1` probe showed `maxDelayedNoticeDay = 359` with `runDay = 360`, so no leak occurred.

**Fix:** Compare absolute ordinals: keep notices with `notice.yearIndex*365 + notice.day < currentYearIndex*365 + runDay`.

**Evidence:** source-verified (`runner/observability.ts#applyObservability`) with runtime-probed negative result.

## F2 (Low) — Generic missing projection does not reconcile sibling counts

`src/farmbench/runner/observability.ts#projectValue` (375–380) filters arrays named in `MISSING_RECORD_KEYS` but does not update adjacent `total`/`count` fields in arbitrary read-tool results. The main `Observation` path does reconcile `fieldCount`, `workOrderCount` and `noticeCount` (240–272), so this affects only generic read data via `applyAgentObservability`.

**Fix:** After filtering, recompute sibling count/total fields for that array or label them view-only in `observability.notes`.

**Evidence:** source-verified (`runner/observability.ts#projectValue` vs `#applyObservability`); runtime-probed confirmation that main-observation counts matched.

## Now-fixed items (verified against current source; stale findings removed)
- Stale finding "delayed views leak current-day records" — resolved: postings/events emptied and notices restricted to earlier days; seed 1 probe showed no current-day notice.
- Stale finding "missing views desync counts" — resolved for the main observation: `fieldCount`, `workOrderIds`, `workOrderCount` and `noticeCount` are recomputed after record removal (`observability.ts` 254–263).
- Stale finding "publication helper has no live caller in dispatcher transcript" — resolved: `observationWithSessionContext` calls both `applyObservability` and `applyAgentObservability` (`dispatcher-transcript.ts` 72/88).
- Stale finding "full fidelity changes the view" — resolved: full returns the same object by reference (runtime-probed).

## Re-run note
This document replaces the previous audit pack. Every previously claimed gap was re-checked against current `src/`; items resolved by recent changes are recorded above as **now-fixed** and are no longer counted as open findings.
