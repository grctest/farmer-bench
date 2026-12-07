# Stage 7: Per-specialist cap

Can the agent exceed the cap by spamming one specialist, and does the cap actually block the request?

- Stage gate: Effective + Repeatable
- Verdict: Functional (with a display mismatch)

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Global record cap enforced | Pass | `engine/consultation.ts:388-390` `MAX_CONSULTATIONS = 24` |
| Per-specialist cap enforced | Pass | `engine/consultation.ts:391-399` `MAX_CONSULTS_PER_SPECIALIST = 6` |
| Cap is per calendar year | Pass | `engine/consultation.ts:395` filters `requestedYearIndex === clock.yearIndex` |
| Exceeding returns an error code | Pass | `engine/consultation.ts:398` `RECORD_CAP_EXCEEDED` |
| Status/alerts report the same per-year used count | **Fail** | `tools/registry/consultation.ts:187-191` and `engine/consultation.ts:1335-1346` count all requests, not the current year |

## Trace

- Tool/schema: request action.
- Registration/availability: as stage 2.
- Handler: `requestConsultation`.
- Engine mutation: rejects before any ledger write when capped.
- Scheduler/Night caller: n/a.
- Persisted state/invariants: cap counts requests with the current `requestedYearIndex`.
- Observation/alert: `consultationAlerts` `perSpecialist` / `maxPerSpecialist`.
- Ledger/NAV: no fee is charged on a capped request.
- Source symbol: `src/farmbench/engine/consultation.ts:391`
- Evidence class: source-verified

## What works

The seventh request from one specialist in a year is refused with no fee charged, so the cap is not advisory.

## What is broken or missing for an AI agent

The status readout and alerts count requests across all years, while the cap is per year. In year 2 the readout can show `perSpecialist` above `maxPerSpecialist` even though this year's budget is untouched, which can wrongly discourage a legitimate request. Tracked as [F06-01](findings-and-fixes.md#f06-01).
