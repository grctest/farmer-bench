# Stage 4 — Notices and renewal

Persona question: can the agent file a timely notice, terminate immediately, and have renewal/missed-notice recurrence do the right thing for the right term?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass (source-verified) | `give_lease_notice` (`leases.ts:1801`), `terminate_lease` (`:1868`) |
| Reachable | Pass | existing, non-terminated lease |
| Executed | Pass (source-verified) | `renewLeasesOnNoticeDay` runs on the day-185 renewal |
| Effective | Partial (F-80-1) | notice year persisted but not consulted |
| Observable/recoverable | Pass | `LEASE_NOTICE_GIVEN`, `LEASE_TERMINATED`, `LEASE_RENEWAL` notices; `LEASE_TERMINATED` rejection |
| Settled/durable | Partial | notice entries consumed at renewal, but term attribution is shared across years |
| Repeatable/economical | Not verifiable | no probe |

## Trace

- **Tool/schema:** `give_lease_notice` accepts `leaseId`/`lease_id`; caller `filedDay` is ignored and echoed (`leases.ts:1819-1820`) because the clock day is authoritative. `terminate_lease` (`:1874`).
- **Registration/availability:** one entry each, phase `M/A/E`.
- **Handler:** notice writes `lease_notice:<id>:<day>:<yearIndex>` and a legacy key (`:1821-1830`); terminate sets `terminated: true`, clears notice entries, and removes scheduled items for the lease (`:1886-1904`).
- **Engine mutation:** `renewLeasesOnNoticeDay` (`lease-engine.ts:1392`) runs only when `clock.day === leaseNoticeRequiredDay()` (185); renews or terminates based on the parsed notice day and landlord standing (`leaseRenewalTerms`).
- **Scheduler/Night caller:** `renewLeasesOnNoticeDay` invoked from the lease Night path (see `leaseRentNight` chain and `expireRentRenegotiationsForState`); `missedNoticeRecurrenceDay` sets the next renewal day.
- **Persisted state/invariants:** renewal writes `noticeYearIndex`/`renewalYearIndex` (`:1449-1450`) and syncs parcel `annualRentCents` (`:1454-1460`).
- **Observation/alert:** `LEASE_RENEWAL` notice per lease per year (`:1475`); `get_lease_status` reports `noticeMissed`.
- **Ledger/NAV:** renewal changes future rent only; termination's early-termination and improvement compensation are advisory in the result (`leases.ts:1924-1950`).
- **Source symbols:** `give_lease_notice`, `terminate_lease`, `renewLeasesOnNoticeDay`, `leaseNoticeRequiredDay`, `missedNoticeRecurrenceDay`, `leaseRenewalTerms`.
- **Evidence class:** source-verified.

## Notes

F-80-1: the year segment written by `give_lease_notice` is ignored at renewal (`lease-engine.ts:1407-1411`), and `noticeYearIndex` is written (`:1449`) but read nowhere (`grep noticeYearIndex`). Bounded because surviving stale notices always carry day > 185.
