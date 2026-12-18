# Gate 5 - Persistent

**Verdict: PASS WITH CAVEATS**

Warnings, deadlines and enabling tools carry absolute day coordinates and survive normal ticks, replay and the crop-year boundary. Two caveats remain: a forecast-horizon alert that is not year-indexed (OBS-05) and a delayed-observability branch that hides active time-limited alerts without disclosing the loss (OBS-08).

## Chain under test

A deadline and its enabling tool crossing day 365, plus a notice replayed on the next day. Persistence is proven by the stored coordinate, not by a same-day read.

## Trace tuple

| Element | Value | Evidence class |
|---|---|---|
| Public tool/action and schema | `get_observation`, `get_notices`, `get_upcoming_obligations` (all read-only) | source-verified (registry entries); committed-artifact (`lat.md/tool-catalog.md`) |
| Registration/availability predicate | Phase `'*'`, always available | source-verified (`registry.ts:1054-1088`) |
| Handler | `src/farmbench/engine/observe.ts#buildObservation` and paged notice reads | source-verified |
| Engine mutation | None for reads; the underlying notices/deadlines are written by engine systems | source-verified |
| Scheduler/Night caller | `scheduledDeadline` projects `state.scheduled`; `namedDeadlines` projects contracts, options, futures, term loans, RMA calendar, policies, certifications, leases, negotiations, obligations, filings, labour, payroll, safety, power, tax, FSA/CRP, ecosystem, transition, lender, auctions and service items | source-verified (`observe-alerts.ts:546-1109`) |
| Persisted state | `NoticeState.yearIndex`, `ScheduledItemState.dueYearIndex`, `DeadlineObservation.dueYearIndex/dueDay`, contract/lease/loan year+day fields | source-verified (`observe.ts:2044-2093`; `observe-alerts.ts:546-581`) |
| Observation/alert | Named deadlines filtered to a 60-day horizon with overdue clamped to `-7` and flagged (`observe-views.ts:5109-5119`); deadlines sorted by `daysUntil` then id (`observe-views.ts:5148-5150`) | source-verified |
| Recovery action | Each deadline carries `enablingTool` only after `validateRegisteredToolReference` resolves it (`observe-alerts.ts:612-624`) | source-verified |
| Buyer/disposal state | `src/farmbench/engine/livestock-processing.ts#processorPickupFromSale` carries the crop-year index across rollover (documented) | committed-artifact (`lat.md/tool-plumbing.md`) |
| Ledger/NAV settlement | Year-boundary settlement uses absolute ordinals (`yearIndex * 365 + day`) in the Night passes | committed-artifact (`lat.md/finance-night.md`); `daysUntilYearDay` source-verified |
| Exact source symbols | `daysUntilYearDay`, `scheduledDeadline`, `namedDeadlines`, `NAMED_DEADLINE_HORIZON_DAYS`, `applyObservability` | source-verified |
| Evidence class | source-verified for the projection and observability math; committed-artifact for the Night settlement wiring | - |

## Proof

- Every path a deadline crosses uses a year component: `daysUntilYearDay` is `(dueYearIndex - yearIndex) * 365 + dueDay - day` (`observe-alerts.ts:575-582`), and the delayed observability branch filters notices by `notice.yearIndex * 365 + notice.day < currentAbsoluteDay` (`observability.ts:213-239`).
- Prompt deadline payloads keep `dueDay` and `daysUntil` (`prompt.ts:464-471`), so the truncation marker cannot turn a dated deadline into an undated one.
- Notices are bounded, not lost: the engine keeps 100 actionable-first notices and republishes `noticeCount`/`noticesDropped`; the prompt keeps the newest 25.

## Gaps

- **OBS-05 (Low)** - forecast-horizon ageing ignores `yearIndex` (`observe-alerts.ts:3291`), so the stale-forecast warning does not mature correctly across the year boundary.
- **OBS-08 (Low)** - `applyObservability` at `delayed` keeps an alert only when `expiresAtTick` is absent or already past (`observability.ts:226-230`), silently hiding active event alerts until they expire; the notes name postings, events and notices but not alerts, and only critical hidden alerts are disclosed in the prompt window via `unobservableCriticalAlerts` (`prompt.ts:545-561`).
- The 60-day named-deadline horizon means a genuine deadline further out is not shown until day 60 before it - a deliberate bound, disclosed by `NAMED_DEADLINE_HORIZON_DAYS`, not a loss of persisted state.
