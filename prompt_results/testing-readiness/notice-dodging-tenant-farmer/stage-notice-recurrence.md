# Stage: notice recurrence

Design intent: `lat.md/land-water.md#Leases` says a missed notice rolls forward via `missedNoticeRecurrenceDay`, and the termination notice is term-scoped.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Yes | `give_lease_notice` registered (`src/farmbench/tools/registry/leases.ts:1801`), `get_lease_status` (`:1751`). |
| Reachable | Yes | phase `M/A/E`; notice deadline 185 (`src/farmbench/engine/lease-shared.ts:14`). |
| Executed | Yes | `give_lease_notice` writes `lease_notice:<id>:<day>` entries (`src/farmbench/tools/registry/leases.ts:1821-1830`). |
| Effective | Partial | `renewLeasesOnNoticeDay` consumes the entry and renews/terminates (`src/farmbench/engine/lease-engine.ts:1392-1496`). |
| Observable/recoverable | Partial | alert uses current year index, not persisted `noticeYearIndex` (`src/farmbench/engine/observe-alerts.ts:681-699`). |
| Settled/durable | Yes | terminated flag / renewal metadata persisted on the agreement (`src/farmbench/engine/lease-engine.ts:1436-1469`). |
| Repeatable/economical | Yes | entry cleared each term so a stale notice cannot end the next term (`:1433-1435`). |

## Per-stage trace

- **Tool/schema:** `give_lease_notice` takes `leaseId`/`lease_id`; a caller `filedDay` is echoed as ignored (`src/farmbench/tools/registry/leases.ts:1820`).
- **Registration/availability:** registered in `leaseToolEntries`; arg alias table `src/farmbench/tools/registry.ts:325`.
- **Handler:** validates lease exists and is not terminated, returns `UNKNOWN_LEASE`/`LEASE_TERMINATED` (`src/farmbench/tools/registry/leases.ts:1813-1818`).
- **Engine mutation:** appends the notice key plus a legacy key (`:1824-1830`).
- **Scheduler/Night caller:** `renewLeasesOnNoticeDay` is called from the Night settlement chain (`src/farmbench/engine/finance/lending-night.ts:46`); standing is adjusted and renewal terms applied (`src/farmbench/engine/lease-engine.ts:1420-1461`).
- **Persisted state/invariants:** `noticeDay`, `renewalDay`, `noticeYearIndex`, `renewalYearIndex` are written on renewal (`:1443-1451`).
- **Observation/alert:** `observe-alerts.ts` pushes `lease_notice` and `lease_renewal` alerts with the current `yearIndex` and `lease.noticeDay`/`lease.renewalDay` (`:681-699`).
- **Ledger/NAV:** no ledger effect at notice time; renewal repriced rent feeds `contractedLeaseRentCents`.
- **Source symbol:** `src/farmbench/engine/lease-engine.ts#renewLeasesOnNoticeDay`, `src/farmbench/engine/lease-shared.ts#missedNoticeRecurrenceDay`, `src/farmbench/engine/observe-alerts.ts` lease loop.
- **Evidence class:** source-verified.

## Notes

The recurrence day itself is day-constant: `leaseNoticeStatus` passes `agreement.noticeDay` (185), and `missedNoticeRecurrenceDay(185)` returns 185 because `185 <= 365` (`src/farmbench/engine/lease-shared.ts:25-30`, `src/farmbench/tools/registry/leases.ts:202-205`). The forward roll is carried only by the year index, which the alert path does not read. See findings F-L1 and F-M1.
