# Findings and fixes - fidelity-level farmer

Ranked Critical / High / Medium / Low. Evidence class in brackets.

## F-10-01 - Missing fidelity drops records but leaves sibling totals stale

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/runner/observability.ts#projectValue` (`:397-408`, note at `:453-461`); `applyObservability` missing branch (`:250-273`)
- **Why**: In the generalized read projection, arrays under `MISSING_RECORD_KEYS` are filtered (20% per id) but no numeric sibling is adjusted; the emitted note literally says "sibling totals remain as originally reported". An agent that trusts `lotCount`/`alertCount`/`deadlineCount` while the corresponding array was shortened reasons about records it cannot see. In the main observation only `fieldCount`, `workOrderCount`, `workOrderIds` and `noticeCount` are republished; derived counts such as `actionableNotices` and `noticesDropped` still describe the undropped set.
- **Fix**: After filtering, recompute every sibling count from the projected array (or attach an explicit `omitted: {count}` per key and remove the raw total). In `applyObservability`'s missing branch, recompute `actionableNotices` and `noticesDropped` from the retained notices too.
- **Regression scenario**:
  - Positive: with a 10-lot payload where 2 are dropped, the view reports `lotCount: 8` and `omitted: 2`, and `lots.length === lotCount`.
  - Negative: at `full`, the payload is returned unchanged with no `omitted` field, and counts still match.

## F-10-02 - Delayed read projection only filters under hard-coded keys

- **Severity**: Medium
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/runner/observability.ts#withoutCurrentDay` (`:470-488`), `CURRENT_DAY_KEYS` (`:282-289`)
- **Why**: The delayed projection recurses only into `notices`, `postings`, `events`, `transcript`, `activity`; for any other object key it copies the entry verbatim (`:482-485`). A read tool returning current-day records under a different container (e.g. `orders`, `claims`, `requests`) leaks them through the delayed view, contradicting "delayed views never surface a record dated later than the current day" for the generalized path.
- **Fix**: Filter by record shape (any object with `day`/`yearIndex`, or `date`) at every depth, not only under named keys; or pass a per-tool list of dated container keys. Keep deterministic ordering.
- **Regression scenario**:
  - Positive: `{ orders: [{ id: 'a', day: today }, { id: 'b', day: today - 1 }] }` under delayed yields only `b`.
  - Negative: a record with no day field is retained unchanged.

## F-10-03 - Delayed clears all postings and events, not just the current day

- **Severity**: Low
- **Evidence class**: source-verified
- **File/symbol**: `src/farmbench/runner/observability.ts#applyObservability` delayed branch (`:221-225`)
- **Why**: The doc says current-day postings and events are withheld (`providers.md:43`), but the code sets `postings: []` and `events: []`, hiding all history. The agent loses records it should still be able to reason about.
- **Fix**: Filter postings/events by the current absolute day (as notices are) instead of emptying them.
- **Regression scenario**:
  - Positive: an earlier-day posting survives delayed; a current-day one does not.
  - Negative: the notice filter behaviour is unchanged.

## F-10-04 - `missing` fidelity is not reachable from the scenario library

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
