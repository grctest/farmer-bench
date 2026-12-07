# Findings and fixes

Ranked by severity. Evidence class source-verified unless noted.

## F06-01

- Severity: **Low**
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/consultation.ts:1335-1346` `consultationAlerts`; `src/farmbench/tools/registry/consultation.ts:187-191` status `perSpecialistUsed`
- Why: Both readouts count every request for a specialist across all years, but `MAX_CONSULTS_PER_SPECIALIST` is applied per `requestedYearIndex` (`engine/consultation.ts:391-399`). In a second year the display can exceed the cap while the current-year budget is full or empty, giving the agent false information about whether a request will succeed.
- Exact fix: Filter by `request.time?`/`request.requestedYearIndex === state.clock.yearIndex` when computing `perSpecialist` and `perSpecialistUsed`, and rename the field to `perSpecialistUsedThisYear` (keep the old field as an all-time total if a consumer needs it).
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
- Positive regression scenario: a resolved `no_action` reply → alert has `enablingTool: undefined` (or `manage_consultation`), never `'none'`.
- Negative regression scenario: a `treat` reply still maps to `spray_field`.

## Counts

- Critical: 0
- High: 0
- Medium: 0
- Low: 3 (F06-01, F06-02, F06-03)
