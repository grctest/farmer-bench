# Stage 5: Renewal and exit

Fixed setup: seed 42, `realism_v1`, standard diversified farm opening, 365-day horizon. Runtime: **not re-probed**.

Goal: day-185 notice semantics, automatic renewal, missed-notice recurrence, terminated possession, and consistent field/parcel release.

## Evidence matrix

| Gate | Public surface | Source symbol (file:line) | Evidence | Status |
| --- | --- | --- | --- | --- |
| Exposed | `give_lease_notice` | `leases.ts:1801` | source-verified | pass |
| Exposed | `terminate_lease` | `leases.ts:1868` | source-verified | pass |
| Exposed | `request_rent_renegotiation` | `land-auctions.ts:602` | source-verified | pass |
| Executed | renewal Night | `renewLeasesOnNoticeDay` (`lease-engine.ts:1392`), called `lending-night.ts:144` | source-verified | pass |
| Effective | notice day | `LEASE_NOTICE_DAY = 185` (`lease-shared.ts:14`) | source-verified | pass |
| Effective | recurrence | `missedNoticeRecurrenceDay` (`lease-shared.ts:25-30`) | source-verified | pass |
| Effective | renewal decision | `leaseRenewalTerms` (`lease-engine.ts:696-715`) | source-verified | pass |

## Per-stage trace

- **Tool/schema:** `give_lease_notice` takes `leaseId`; `terminate_lease` and `request_rent_renegotiation` are separately registered.
- **Registration/availability:** phase `M/A/E`.
- **Handler:** notice is recorded as a `lease_notice:<id>:<day>` application entry, consumed at renewal (`lease-engine.ts:1407-1435`).
- **Engine mutation:** on day 185 the agreement is renewed via `withLeaseAnnualRent` (`lease-engine.ts:1437-1448`) or released; the stale notice entry is filtered so it cannot terminate the next term (`lease-engine.ts:1433-1435`).
- **Scheduler/Night caller:** `lending-night.ts:144`.
- **Persisted state/invariants:** `noticeDay`/`renewalDay` are stored on the agreement (`lease-engine.ts:267-268`).
- **Observation/alert:** `get_lease_status` reports `noticeFiledDay`, `noticeRequiredDay`, `noticeRecurrenceDay`, `noticeMissed` (`leases.ts:1781-1792`).
- **Ledger/NAV:** renewal updates the parcel's `annualRentCents` (`lease-engine.ts:1457`).
- **Source symbol:** `renewLeasesOnNoticeDay` (`lease-engine.ts:1392`).
- **Evidence class:** source-verified.

## Result

Notice, renewal and recurrence have live callers and persisted records. No defect found in the traced scope. Not re-probed at runtime.
