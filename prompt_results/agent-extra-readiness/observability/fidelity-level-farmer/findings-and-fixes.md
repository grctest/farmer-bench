# Findings and fixes - fidelity-level farmer

Ranked Critical / High / Medium / Low. Evidence class in brackets.

## F-10-01 - Missing fidelity drops records but leaves sibling totals stale

Re-verified: `src/farmbench/runner/observability.ts:397-408` (filter), `:453-461` (root-only note "sibling totals remain as originally reported"), `:242-274` (main missing branch republishes only `fieldCount`, `workOrderIds`, `workOrderCount`, `noticeCount`) (source-verified). `actionableNotices`/`noticesDropped` are computed pre-drop in `engine/observe-views.ts:3508-3542,4105-4106`.

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/runner/observability.ts#projectValue` (`:397-408`, note at `:453-461`); `applyObservability` missing branch (`:250-273`)
- **Why**: In the generalized read projection, arrays under `MISSING_RECORD_KEYS` are filtered (20% per id) but no numeric sibling is adjusted; the emitted note literally says "sibling totals remain as originally reported". An agent that trusts `lotCount`/`alertCount`/`deadlineCount` while the corresponding array was shortened reasons about records it cannot see. In the main observation only `fieldCount`, `workOrderCount`, `workOrderIds` and `noticeCount` are republished; derived counts such as `actionableNotices` and `noticesDropped` still describe the undropped set.
- **Fix**: After filtering, recompute every sibling count from the projected array (or attach an explicit `omitted: {count}` per key and remove the raw total). In `applyObservability`'s missing branch, recompute `actionableNotices` and `noticesDropped` from the retained notices too.
- **Regression scenario**:
  - Positive: with a 10-lot payload where 2 are dropped, the view reports `lotCount: 8` and `omitted: 2`, and `lots.length === lotCount`.
  - Negative: at `full`, the payload is returned unchanged with no `omitted` field, and counts still match.

## F-10-02 - Delayed read projection only filters under hard-coded keys

Re-verified: `withoutCurrentDay` copies non-`CURRENT_DAY_KEYS` entries verbatim at `src/farmbench/runner/observability.ts:482-486`; `CURRENT_DAY_KEYS` is `:282-289`; `isCurrentDayRecord` only reads `day`/`yearIndex` (`:490-504`) (source-verified).

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/runner/observability.ts#withoutCurrentDay` (`:470-488`), `CURRENT_DAY_KEYS` (`:282-289`)
- **Why**: The delayed projection recurses only into `notices`, `postings`, `events`, `transcript`, `activity`; for any other object key it copies the entry verbatim (`:482-485`). A read tool returning current-day records under a different container (e.g. `orders`, `claims`, `requests`) leaks them through the delayed view, contradicting "delayed views never surface a record dated later than the current day" for the generalized path.
- **Fix**: Filter by record shape (any object with `day`/`yearIndex`, or `date`) at every depth, not only under named keys; or pass a per-tool list of dated container keys. Keep deterministic ordering.
- **Regression scenario**:
  - Positive: `{ orders: [{ id: 'a', day: today }, { id: 'b', day: today - 1 }] }` under delayed yields only `b`.
  - Negative: a record with no day field is retained unchanged.

## F-10-03 - Delayed clears all postings and events, not just the current day

Re-verified: `postings: []`, `events: []` at `src/farmbench/runner/observability.ts:221-225`, against the documented "strips current-day notices, postings and events" in `lat.md/providers.md:43` (source-verified).

- **Severity**: Low
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/runner/observability.ts#applyObservability` delayed branch (`:221-225`)
- **Why**: The doc says current-day postings and events are withheld (`providers.md:43`), but the code sets `postings: []` and `events: []`, hiding all history. The agent loses records it should still be able to reason about.
- **Fix**: Filter postings/events by the current absolute day (as notices are) instead of emptying them.
- **Regression scenario**:
  - Positive: an earlier-day posting survives delayed; a current-day one does not.
  - Negative: the notice filter behaviour is unchanged.

## F-10-04 - `missing` fidelity is not reachable from the scenario library

Re-verified: `src/farmbench/runner/scenario-library.ts:789-792` maps `missing -> full`; the scenario vocabulary is validated to `full|noisy|delayed` at `:662-667`. Precision note: the substitution is not completely silent in the result - `ScenarioRunResult.observabilityLevel` (`:754,803`) keeps the requested level next to the mapped `observability` - but no explicit downgrade marker is emitted and the run itself uses the mapped level (source-verified).

- **Severity**: Low
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/runner/scenario-library.ts` (`:789-792`)
- **Why**: The four-level taxonomy is authoritative (`observability.ts:22-27`), but `runScenario` maps a `missing` run-config level to `full` because scenario configuration uses the three-level subset. A normal scenario run silently runs at `full` when the operator asked for `missing`, so the level cannot be exercised end-to-end through the standard path.
- **Fix**: Either support `missing` in the scenario vocabulary or emit an explicit `observabilityDowngraded: 'missing->full'` field so the substitution is visible rather than silent.
- **Regression scenario**:
  - Positive: requesting `missing` either runs `missing` or reports the downgrade in the result provenance.
  - Negative: `full`/`noisy`/`delayed` continue to pass through unchanged.

## Verified - not a defect

- `full` returns the input untouched (`observability.ts:189-190,352-353`).
- Neither projection receives `FarmState`; mutations are never projected (`dispatcher-transcript.ts:69-70`).
- Noisy keeps ids and counts (`transformFields`/`transformHerds` spread the originals).
- The report key never exposes the raw seed (`:194,278-280`).

## New findings (enhancement pass)

## NEW-01 - Delayed fidelity leaves the current-day transcript visible

- **Severity**: Low
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/runner/dispatcher-transcript.ts#observationWithSessionContext` (`:83-94`); `src/farmbench/runner/observability.ts#applyObservability` delayed branch (`:213-240`)
- **Why**: For `get_observation`, the dispatcher injects `currentDayTranscript(session)` into `activity.transcript` and then applies the delayed level, but the delayed branch only sets `postings: []` and `events: []`; it spreads the rest of `activity`, so the current-day transcript survives. `currentDayTranscript` returns only entries from the current day (`dispatcher-transcript.ts:26-43`), and the generalized projection already treats `transcript` as a current-day key (`observability.ts:282-289`). Delayed therefore still surfaces current-day records on the main observation path, contrary to its own delay semantics.
- **Fix**: In the delayed branch, also filter or empty `activity.transcript` (e.g. drop entries at the current tick/day, or omit it entirely like postings/events). Keep it present for `full`.
- **Regression scenario**:
  - Positive: under delayed, a transcript entry recorded today is absent from `activity.transcript`, while an earlier-day entry (if one were retained) is kept; under `full` both are present.
  - Negative: notices/postings/events filtering is unchanged, and the dispatch-level read projection (`CURRENT_DAY_KEYS` includes `transcript`) keeps its current behaviour.

## NEW-02 - Delayed day arithmetic hard-codes 365 instead of `DAYS_PER_CROP_YEAR`

- **Severity**: Low
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/runner/observability.ts#applyObservability` delayed branch (`:214-219`); `src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR` (`:12`)
- **Why**: `currentAbsoluteDay` and the notice cutoff use the literal `365`, while the canonical calendar length is `DAYS_PER_CROP_YEAR` (365 today, exported through `runner/limits.ts:31` and used by `dispatcher.ts:481` and `dispatcher-transcript.ts:33`). The values agree today, so behaviour is correct, but a calendar change would silently misclassify notices as current-day/earlier in delayed views.
- **Fix**: Import `DAYS_PER_CROP_YEAR` from `core/calendar.ts` and use it in both expressions.
- **Regression scenario**:
  - Positive: with the current calendar the delayed notice filter produces exactly the same output as today (same seed/observation), and a same-day notice is still hidden while an earlier-day notice is kept across a year boundary.
  - Negative: `full`/`noisy`/`missing` outputs are unchanged, and no other consumer of `DAYS_PER_CROP_YEAR` changes behaviour.

## Enhancement pass summary

| Finding | Disposition |
| --- | --- |
| F-10-01 | Confirmed (source-verified at current lines) |
| F-10-02 | Confirmed (source-verified at current lines) |
| F-10-03 | Confirmed (source-verified at current lines) |
| F-10-04 | Confirmed with precision note (requested level retained in `observabilityLevel`) |
| NEW-01 | New - Low - delayed leaks current-day transcript |
| NEW-02 | New - Low - hard-coded 365 day arithmetic |

Counts: 4 confirmed / 0 corrected / 0 invalidated / 2 new. No fix was found to regress another consumer; NEW-01's fix touches only the delayed branch of the main observation and does not affect the generalized read projection. Runtime not re-probed.
