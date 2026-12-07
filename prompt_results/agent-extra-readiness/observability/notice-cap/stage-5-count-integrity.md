# Stage 5: Count integrity

Confirm `noticeCount` reports the total while the returned list is truncated, without claiming an undercount.

## Evidence matrix

| Check | Result | Evidence | Class |
| --- | --- | --- | --- |
| `noticeCount` is total state notices | Pass | `state.notices.length` `observe.ts:3255` | source-verified |
| drops disclosed | Pass | `noticesDropped` `observe.ts:3257`, `observe-views.ts:3542` | source-verified |
| delta discloses drops | Pass | `ObservationDelta.noticesDroppedDelta` `observe.ts:3626-3633` | source-verified |
| count equals visible + dropped | **No** when cold exposures exist | `notices: [...notices, ...coldExposureNotices]` `observe.ts:3256`; `coldExposureNotices` from `3151-3161` | source-verified |

## Stage trace

- Tool/schema: `noticeCount`, `noticesDropped` (`observe.ts:1984,2014`).
- Handler: `buildObservation` (`observe.ts:3255-3258`).
- Observation/alert: `noticeCount - notices.length` can be negative because synthetic notices are added after the cap and are not in `state.notices`.
- Ledger/NAV: n/a.

The prompt's warning is correct: the reported count is the total of persisted notices, so it does not understate persisted drops. The defect is the opposite direction: visible synthetic notices make the list longer than the count.

**Stage verdict: partially functional.**
