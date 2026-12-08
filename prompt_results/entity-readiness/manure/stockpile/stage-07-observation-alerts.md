# Stage 7 - Observation and alerts

## Verdict: partially functional

Alerts and observations disclose capacity, due dates, fines and enabling tools,
but the dedicated freeboard alert is unreachable and the MMP overdue alert
clears after the penalty while the fee is still unpaid.

## Evidence matrix

| Gate | Surface | Predicate | Payload | Enabling tool | Source | Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| Exposed | `manureAlerts` | storage present | near-capacity, reconciliation, MMP overdue, cured, turn-due | `manage_manure` / `file_report` | `manure-storage.ts:1127-1214` | source-verified |
| Exposed | `buildObservation` manure readiness | plan/storage/records present | mmp cadence, per-facility `fillPct`, `daysToFull` | `get_mmp_status`, `manage_manure`, `get_manure_applications` | `observe.ts:2823-2863` | source-verified |
| Exposed | notice enabling tools | notice code | overflow/MMP/missed/spill/notice/inspection | mapped | `observe-alerts.ts:3358-3365` | source-verified |
| Broken | `manure:unsafe_freeboard` | `fill < 0.8` and `!manureStorageSafe` | unreachable | `manage_manure` | `manure-storage.ts:1143-1168` | source-verified |

## Trace

- Near-capacity alert fires at `fill >= 0.8` or `daysToFull <= 7`; the freeboard branch is an `else if`, and at `fill < 0.8` the freeboard (`capacity-level > 0.2*capacity`) always exceeds the 10% requirement, so it can never fire -> SP-04.
- `mmpCadenceView` excludes a due year once `mmp_penalized:<year>` is recorded (`manure-storage.ts:1277`), so `manure:mmp_overdue` disappears after the Night penalty although `lastAnnualFeePaidYearIndex` is still behind -> SP-04 (shared with the management-plan audit).
- `get_waste_status` exposes the state-derived Night due day alongside the caller schedule (`registry/operations.ts:111-143`), so an overdue pickup cannot look current by accident - within the crop year. After the year rolls over, a pickup recorded in the prior year makes the Night due flag read false (see NEW-03 in the waste-duty audit).
