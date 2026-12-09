# Findings and fixes

Ranked by severity. Evidence class source-verified unless noted.

## F06-01

- Severity: **Low**
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/consultation.ts:1335-1346` `consultationAlerts`; `src/farmbench/tools/registry/consultation.ts:187-191` status `perSpecialistUsed`
- Why: Both readouts count every request for a specialist across all years, but `MAX_CONSULTS_PER_SPECIALIST` is applied per `requestedYearIndex` (`engine/consultation.ts:391-399`). In a second year the display can exceed the cap while the current-year budget is full or empty, giving the agent false information about whether a request will succeed.
- Exact fix: Filter by `request.time?`/`request.requestedYearIndex === state.clock.yearIndex` when computing `perSpecialist` and `perSpecialistUsed`, and rename the field to `perSpecialistUsedThisYear` (keep the old field as an all-time total if a consumer needs it).
- Improved fix: There is no `request.time` field - filter only on `request.requestedYearIndex === state.clock.yearIndex` (both the registry `perSpecialistUsed` map and the `perSpecialist` count in `consultationAlerts`). Rename the registry map to `perSpecialistUsedThisYear` but keep `perSpecialistUsed` as an all-time total, and apply the same split to the alert fields (`perSpecialist` -> per-year, `perSpecialistAllTime` -> total) so an existing consumer is not silently re-scoped. The message at `engine/consultation.ts:1359` should also say "this year" once the count is year-scoped.
- Positive regression scenario: 6 requests in year 0 → year 1 status shows `perSpecialistUsedThisYear: 0` and a new request succeeds.
- Negative regression scenario: 6 requests in year 0 → the 7th request in year 0 still returns `RECORD_CAP_EXCEEDED`.

## F06-02

- Severity: **Low**
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/consultation.ts:367-379` duplicate-brief window
- Why: The lower-bound clause `Math.abs(delta) >= 0` is always true, so it expresses nothing; the intended window is only the upper bound `<= DUPLICATE_BRIEF_WINDOW_DAYS`. It is dead logic that makes the duplicate rule look two-sided when it is not.
- Exact fix: Remove the `>= 0` clause (or replace it with an explicit `delta >= 0` if only past requests should count) and hoist `delta` into a local.
- Positive regression scenario: identical brief 10 days later → `DUPLICATE_CONSULT`.
- Negative regression scenario: identical brief 91 days later → accepted.

## F06-03

- Severity: **Low**
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/consultation.ts:1112-1128` `consultEnablingTool`
- Why: For `no_action` it returns the literal `'none'`, and alerts copy that into `enablingTool` (`:1354`, `:1373`). An agent that follows the field will try to call a tool named `none`, which does not exist.
- Exact fix: Return `undefined` (and make `ConsultationAlert.enablingTool` optional) for `no_action`, or return a real informational tool such as `manage_consultation action=status`.
- Improved fix: `ConsultationAlert.enablingTool` is already optional (`engine/consultation.ts:1314`), so only the return type and the two message templates need work: change `consultEnablingTool` to `string | undefined`, skip the `use ${enablingTool}` / `enabling tool ${enablingTool}` clauses when it is undefined (`:1359`, `:1377`), and keep the status readout's `enablingTool` field omitted rather than serialized as `'none'` (`tools/registry/consultation.ts:225`). Returning `manage_consultation action=status` instead is the smaller, non-breaking alternative.
- Positive regression scenario: a resolved `no_action` reply → alert has `enablingTool: undefined` (or `manage_consultation`), never `'none'`.
- Negative regression scenario: a `treat` reply still maps to `spray_field`.

## New findings (enhancement pass)

### NEW-01

- Severity: **Medium**
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/consultation.ts:437` (`id: \`CONSULT-${clock.yearIndex}-${clock.day}-${requests.length}\`` in `requestConsultation`); `#cancelConsultation` (`:1412-1529`) removes a record; `src/farmbench/engine/state/invariants-extra.ts:1328-1331` (`assertConsultationState` unique-id assertion); `src/farmbench/runner/dispatcher.ts:1518-1534` post-invoke invariant gate.
- Why: The id suffix is the current record count, but `cancelConsultation` deletes records. Book two consults on one day (ids `...-0`, `...-1`), cancel the first, then book again: the count is 1 so the new record reuses the surviving `...-1` id. `assertConsultationState` throws on duplicate ids and the dispatcher validates invariants after every mutating call, so the new paid request is rejected with `VALIDATION_ERROR` / `INVARIANT_VIOLATION` and rolled back - the agent cannot book until the day changes. If the invariant gate were bypassed, the duplicate id would also collide in `NOTICE-CONSULT-<id>` and make every `find(id)` consumer (`applyNutritionistAdvice`, `resolveSecondOpinion`, `consultationAdviceFresh`) address the wrong record.
- Exact fix: Allocate the id from a persisted monotonic sequence (e.g. `consultations.nextSequence`, defaulting to `max(existing suffix) + 1` for legacy snapshots) instead of `requests.length`; keep the year/day prefix for readability. Never reuse an id after cancellation.
- Positive regression scenario: book two consults on one day, cancel the first, book a third → the third gets a fresh id, is accepted, and the two retained records have unique ids.
- Negative regression scenario: cancelling a reply still removes it and the 24/6 caps still count only retained records.

## Counts

- Critical: 0
- High: 0
- Medium: 1 (NEW-01)
- Low: 3 (F06-01, F06-02, F06-03)

## Enhancement pass summary

| Finding | Original | Disposition | Fix assessment |
|---|---|---|---|
| F06-01 | Low | Confirmed (re-verified `engine/consultation.ts:1335-1336`, `:391-399`; `tools/registry/consultation.ts:187-191`) | Needs improvement (nonexistent `request.time`; alert field split) |
| F06-02 | Low | Confirmed (re-verified `engine/consultation.ts:367-379`) | Valid as written |
| F06-03 | Low | Confirmed (re-verified `engine/consultation.ts:1123-1124`, `:1354`, `:1373`) | Needs improvement (message interpolation; field already optional) |
| NEW-01 | - | New (Medium): duplicate consult id after cancel + same-day rebook | - |

Counts: confirmed 3, corrected 0, invalidated 0, new 1. Evidence classes: all source-verified; runtime not re-probed.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| F06-01 | Low | DUPLICATE | `prompt_results/entity-readiness/contractors/veterinarian#NEW-02` - same lifetime per-specialist count against a per-year cap; still present at `engine/consultation.ts:1335-1336` and `tools/registry/consultation.ts:187-191` |
| F06-02 | Low | OPEN | `engine/consultation.ts:373-378` still tests `Math.abs(delta) >= 0` before the window bound; no register fix covers it |
| F06-03 | Low | OPEN | `engine/consultation.ts:1123-1124` still returns `'none'`; copied at `:1354`, `:1373` and `tools/registry/consultation.ts:225` |
| NEW-01 | Medium | DUPLICATE | `prompt_results/entity-readiness/contractors/accountant#NEW-02` (Critical) - same id reuse after cancel from `CONSULT-<year>-<day>-<requests.length>` at `engine/consultation.ts:437` |
<!-- closure-pass:end -->
