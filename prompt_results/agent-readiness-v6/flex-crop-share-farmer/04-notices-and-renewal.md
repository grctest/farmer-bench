# Stage 4 — Notices and renewal

**Stage verdict: Partially functional.** Notice filing, day-185 Night renewal,
missed-notice rollover and immediate termination are live and internally
consistent. Stale notices from an earlier term no longer end a later term (the
former F1 defect is resolved), but one notice is written under two application
keys (FCS-L1) and `get_lease_status` flags `noticeMissed` before the deadline
(FCS-L3). No seed was probed.

## Public surface and exact schema

| Tool / action | Registry entry | Phase / domain | Exported schema (introspected current) | Evidence class |
|---|---|---|---|---|
| `give_lease_notice` | `leasesToolEntries` order 29.7 | `M/A/E` / `leases` | generated, 398 props incl. `lease_id`, `filed_day`/`filedDay` (echoed, ignored), `action` | source-verified (+ `docs/reference/tools/leases-5.json` committed-artifact) |
| `terminate_lease` | `leasesToolEntries` order 29.8 | `M/A/E` / `leases` | generated, 398 props incl. `lease_id`, `action` | source-verified (+ `docs/reference/tools/leases-6.json` committed-artifact) |
| `renewLeasesOnNoticeDay` | Night helper, not a tool | `night` | called by `lending-night.ts#settlementSweepsNight:131` → `finance-system.ts:183` | source-verified |

## Complete trace

- **Registration / availability:** both tools are M/A/E with no prerequisite
  (`registry.ts#availableToolsForState` 1054–1088).
- **Handler (`give_lease_notice`):** `leases.ts:1967–2022` resolves the lease,
  refuses `UNKNOWN_LEASE`/`LEASE_TERMINATED`, uses the **clock day** as
  `filedDay` (caller `filedDay` echoed in `ignoredArgs`, 1979–1980), and writes
  both `lease_notice:<id>:<day>:<year>` and the legacy
  `lease_notice:<id>:<day>` after clearing prior entries (1981–1990). It emits
  a `LEASE_NOTICE_GIVEN` notice and returns `timely: filedDay <= noticeDay`.
- **Handler (`terminate_lease`):** `leases.ts:2034–2115` sets `terminated:true`,
  clears all notice entries for the lease (2051–2053), drops **all** scheduled
  items whose `productId` is the lease id (2062–2064), appends a
  `LEASE_TERMINATED` notice, and returns advisory-only
  `earlyTerminationCents` / `improvementCompensationCents` with an explicit
  "no cash posts" note (2084–2111). Termination does not release the leased
  parcel/field — out of persona scope beyond rent/share cleanup.
- **Engine (`renewLeasesOnNoticeDay`):** `lease-engine.ts:1583–1715` returns
  immediately unless `clock.day === leaseNoticeRequiredDay()` (185) and there
  are agreements (1587–1590). For each active agreement it reads the
  year-stamped notice key first, then the legacy key (1598–1608), treats a
  wrong-year notice as `staleNotice`/null (1612–1619), computes
  `leaseRenewalTerms` and a 5% missed-notice rent uplift (1626–1636), adjusts
  landlord standing by `landlordStandingDelta` using `leaseRentPaidInFull`
  (1637–1643), clears all notice entries for the lease (1646–1648), and either
  renews (with `noticeYearIndex`/`renewalYearIndex` bumped and
  `renewalDay = missedNoticeRecurrenceDay(365)`, 1649–1674) or marks terminated
  on a timely notice (1675–1682). It emits one `LEASE_RENEWAL` notice (1683–1702).
- **Shared helpers:** `lease-shared.ts#leaseNoticeRequiredDay` = 185 (21–23),
  `#missedNoticeRecurrenceDay` = `termEndDay <= 365 ? 185 : termEndDay + 185`
  (26–31); `lease-engine.ts#leaseTerminatedByNotice` (341–343),
  `#leaseRenewsAutomatically` (687–689), `leases.ts#leaseRenews` (21–23,
  re-export-only wrapper).
- **Scheduler / Night caller:** `finance-system.ts#createFinanceSystem:183`
  calls `settlementSweepsNight`, which calls `renewLeasesOnNoticeDay` at
  `lending-night.ts:131`. The day-215 rent pass (`finance-system.ts:168`) runs
  before it in the same night.
- **Persisted state / invariants:** notice keys in `programsState.applications`,
  `noticeDay`/`noticeYearIndex`/`renewalDay`/`renewalYearIndex` on the agreement,
  `terminated` flag; `assertStateInvariants` checks lease identity/parcel/field
  uniqueness (1417–1434) and rent schedules for active leases (1453–1477).
- **Observation / alert:** `get_lease_status` returns `noticeFiledDay`,
  `noticeFiledYearIndex` and `leaseNoticeStatus` (`leases.ts:1928–1949`);
  `LEASE_NOTICE_GIVEN`, `LEASE_RENEWAL`, `LEASE_TERMINATED` notices are persisted.
- **Ledger / NAV:** renewal re-prices rent through `withLeaseAnnualRent`
  (`lease-engine.ts:323–338`) and syncs the leased parcel's `annualRentCents`
  (1667–1673); NAV's rent liability and the payable wall follow the new
  installments. Termination removes scheduled share items so they cannot post
  later; it books no early-termination cash (advisory only, per doc).
- **Exact source symbols:** `src/farmbench/tools/registry/leases.ts#give_lease_notice`,
  `#terminate_lease`, `#leaseNoticeStatus`; `src/farmbench/engine/lease-engine.ts#renewLeasesOnNoticeDay`,
  `#leaseRentPaidInFull`, `#withLeaseAnnualRent`; `src/farmbench/engine/lease-shared.ts#leaseNoticeRequiredDay`,
  `#missedNoticeRecurrenceDay`.

## Evidence matrix

| Gate | Evidence | Result |
|---|---|---|
| Exposed | One entry each, M/A/E; caller `filedDay` echoed as ignored | Pass |
| Reachable | Notice/renewal tools need no enabling seam; notices visible in status | Pass |
| Executed | Handlers write notice markers and term flags; Night renewal has a live caller | Pass |
| Effective | Timely notice terminates at renewal; missed notice rolls over with +5% rent; termination clears scheduled shares | Pass |
| Observable / recoverable | Specific codes and named notices; `request_rent_renegotiation` recovery hint is currently dead (FCS-C1) | Partial |
| Settled / durable | Notice entries cleared on renewal/termination; rent reprice syncs parcel; no double terminate | Pass (FCS-L1 duplicate write) |
| Repeatable | Second-cycle renewal uses year-stamped keys; idempotent per-year keys | Pass |

## Persona-specific notes

- Filing deadline is a hard calendar fact: `LEASE_NOTICE_DAY = 185`
  (`lease-shared.ts:12`); a notice after 185 does not terminate the lease at the
  next renewal (`lease-engine.ts#leaseRenewsAutomatically:687–689`).
- `get_lease_status.noticeMissed` is **not** a reliable deadline signal before
  day 185 (FCS-L3); compare `noticeRequiredDay`/`noticeRecurrenceDay` and the
  clock instead.
- The former F1 stale-notice scenario (a year-0 notice ending a year-1 term) is
  not reproduced at current source: the year-stamped key wins and wrong-year
  notices are nulled before the-term decision (resolved item in
  `findings-and-fixes.md`).
