# Stage 4 — Notices and renewal (flex crop-share farmer)

## Stage verdict

**Not functional.** Notice filing, daily validation, scheduled cleanup and the day-185 renewal caller exist, but the filing day is caller-supplied and consumed by renewal, so a late notice can be backdated.

## Scope

`give_lease_notice` with `leaseId` and `filedDay`, then `terminate_lease`; deadline math, caller-supplied filing dates, missed-notice recurrence, Night renewal, immediate termination and future installment/share cleanup.

## Evidence chain

| Gate | Current source | Label |
|---|---|---|
| Registry entry + phase | `give_lease_notice` and `terminate_lease` M/A/E in `src/farmbench/tools/registry/leases.ts#leasesToolEntries:956,1028` | source-verified |
| Provider schema / aliases | `leaseId`/`lease_id`, `filedDay` (optional, defaults to `state.clock.day`) | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool`; handler checks integer day in 1..365 | source-verified |
| Handler | `leases.ts:974-1020` builds key `lease_notice:${leaseId}:${filedDay}`, notice id via `uniqueNoticeId`, `timely: filedDay <= agreement.noticeDay` | source-verified |
| Engine mutation | `renewLeasesOnNoticeDay` at `src/farmbench/engine/lease-engine.ts#renewLeasesOnNoticeDay:1054-1153` parses the day back out of the key and decides renewal/termination | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight` calls `renewLeasesOnNoticeDay` (via finance-system) | source-verified |
| Persisted state / invariants | Notice as `programsState.applications` key; agreement `terminated` flag; `assertStateInvariants` | source-verified |
| Observation | `LEASE_NOTICE_GIVEN` and `LEASE_RENEWAL` notices | source-verified |
| Ledger / NAV / scoring | Renewal changes `annualRentCents` used by `src/farmbench/engine/scoring.ts#contractedLeaseRentCents` | source-verified |

## Positive path

A notice filed before day 185 with `filedDay == state.clock.day` stores a timely key; at the day-185 Night sweep the agreement is terminated (or renewed at revised rent if no timely notice), and future installments stop.

## Negative / guard path

A caller on day 300 can pass `filedDay: 1`; the handler stores a timely key and reports `timely:true`, and `renewLeasesOnNoticeDay` terminates the lease at renewal even though the real filing was late. `missedNoticeRecurrenceDay` and `cropShareSettlementCents` have no live callers (dead helpers).

## Citations

`src/farmbench/tools/registry/leases.ts#leasesToolEntries`, `src/farmbench/engine/lease-engine.ts#renewLeasesOnNoticeDay`, `src/farmbench/engine/lease-engine.ts#leaseRenewalTerms`, `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight`, `src/farmbench/engine/leases.ts#missedNoticeRecurrenceDay`, `src/farmbench/core/ids.ts#uniqueNoticeId`.

## Evidence labels

All claims source-verified. Runtime not re-probed.

## Stage findings

- F3-80-2 — High — ignore caller `filedDay` for deadline math; store the state clock day in the notice key/payload and derive `timely` from that persisted value.
