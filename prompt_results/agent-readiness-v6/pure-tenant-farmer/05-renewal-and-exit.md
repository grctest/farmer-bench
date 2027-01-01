# 05 · Renewal and exit

**Run context:** seed `--seed 1` (not executed) · ruleset `realism_v1` ·
opening `standard` · horizon 365 (year 0, day 1–365).

## Goal

Verify day-185 notice semantics, automatic renewal, missed-notice recurrence,
terminated possession, field/parcel release, and rent renegotiation.

## Findings summary

- Notice day is 185 (`LEASE_NOTICE_DAY = 185`,
  `leaseNoticeRequiredDay() = 185`). `give_lease_notice` writes the
  year-stamped `lease_notice:<leaseId>:<day>:<year>` plus the legacy key; a
  notice from a prior year is treated as stale by `renewLeasesOnNoticeDay`.
- `renewLeasesOnNoticeDay` runs only on day 185 (Night), renews the same lease
  id on `leaseRenewalTerms` when there is no timely notice or the notice is
  missing/missed; a missed notice adds `MISSED_NOTICE_RENT_UPLIFT_PCT = 5` and
  sets `renewalDay = missedNoticeRecurrenceDay(365) = 185` (recurring every
  year). It clears the notice entries it consumed.
- **Critical defect (PTF-01):** both `terminate_lease` and the timely
  non-renewal branch of `renewLeasesOnNoticeDay` only set `terminated: true`.
  They do **not** remove the leased parcel or its field, and no crop or
  scheduler gate checks the lease. `land-enterprises.ts#hasActiveLandTenure`
  explicitly notes "terminate_lease leaves the parcel and field behind" and
  only blocks land-enterprise rent. A tenant can `create_lease` on day 2,
  `terminate_lease` on day 2, then plant/harvest that field rent-free for the
  rest of the year and subsequent years.
- **High defect (PTF-03):** `decide_rent_renegotiation` is unreachable from the
  provider surface: its exported schema is only `action|verb|dry_run`, and
  `decision`/`answer` are absent even from the per-domain validation schema, so
  a call with the required payload fails validation. Only
  `request_rent_renegotiation` works; its `enablingTool` points to a dead tool.
- Renegotiation expiry: `expireRentRenegotiationsForState` runs at the start of
  `leaseRentNight` and closes requests past the 14-day deadline
  (`RENT_RENEGOTIATION_EXPIRY_DAYS = 14`).
- `terminate_lease` returns an advisory early-termination settlement
  (`leaseEarlyTerminationCents`, `leaseImprovementCompensationCents`) that no
  tool can settle ("no cash posts until an enabling tool settles the notice") —
  the advice has no enabling tool.

## Evidence matrix

| Stage action | Public tool / action & schema | Registration & availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Give termination notice | `give_lease_notice` (`leases`, M/A/E; `lease_id`) | `leases.ts:2294`; no gate | `leases.ts:2296` | writes `lease_notice:<id>:<day>:<year>` + legacy key + notice; ignores caller `filedDay` | consumed at day 185 by `renewLeasesOnNoticeDay` | `programsState.applications`; notice id unique | `get_lease_status` → `noticeFiledDay`/`noticeMissed` | none | `give_lease_notice`, `leaseNoticeStatus` (`leases.ts:224`) | source-verified |
| Automatic renewal / missed notice | n/a (Night) | `renewLeasesOnNoticeDay` | n/a | renews same lease id with `leaseRenewalTerms`; +5% on missed notice; clears notice | `settlementSweepsNight` (`lending-night.ts:178`) | `lease.annualRentCents`, `installments`, `renewalYearIndex=year+1`, parcel `annualRentCents`; `NOTICE-LEASE-RENEWAL-*` notice | notice message explains uplift + renegotiation | renewal rewrites installments (PTF-06) | `renewLeasesOnNoticeDay` (`lease-engine.ts:1615`), `leaseRenewalTerms` (`lease-engine.ts:724`), `missedNoticeRecurrenceDay` (`lease-shared.ts:26`), `leaseRenews` (`leases.ts:21`) | source-verified |
| Terminate a lease | `terminate_lease` (`leases`, M/A/E; `lease_id`) | `leases.ts:2361`; no gate | `leases.ts:2363` | sets `terminated:true`, clears notice keys, removes `scheduled` where `productId===leaseId`, adds notice | pre-`leaseRentNight` guard skips terminated; `renewLeasesOnNoticeDay` skips terminated | **parcel/field left in place** (PTF-01); agreement stays | notice `LEASE_TERMINATED`; `get_lease_status` shows terminated | future rent stopped; advisory early-termination amount only (no cash) | `terminate_lease`, `leaseEarlyTerminationCents`, `leaseImprovementCompensationCents` | source-verified |
| Notice expiry / non-renewal termination | n/a (Night) | day 185 branch | n/a | non-renewal branch sets `terminated:true` | `renewLeasesOnNoticeDay` | **parcel/field left in place** (PTF-01) | `LEASE_RENEWAL` notice says refused | no further rent | `renewLeasesOnNoticeDay` (`lease-engine.ts:1615`) | source-verified |
| Request rent renegotiation | `request_rent_renegotiation` (`leases`, M/A/E; `lease_id`, `proposedRentCents*`) | `land-auctions.ts:818`; no gate | `land-auctions.ts:820` | `renegotiateLeaseRent` quote; stores pending `RENEG-*` with 14-day deadline | `expireRentRenegotiationsForState` at `leaseRentNight` start | `landAuctions.renegotiations` | returns `enablingTool: 'decide_rent_renegotiation'` | none until accepted | `request_rent_renegotiation`, `renegotiateLeaseRent` (`lease-engine.ts:1031`), `rentRenegotiationDeadline` | source-verified |
| Decide rent renegotiation | `decide_rent_renegotiation` (`leases`, M/A/E; needs `requestId`+`decision`) | `land-auctions.ts:924`; **provider schema only action/verb/dry_run** | `land-auctions.ts:926` | `decideRentRenegotiationForState` applies rent to both installments + parcel | n/a | pending request status; rent update; `NOTICE-RENEGOTIATION-*` | **unreachable** (PTF-03) | accepted rent applies to both installments | `decide_rent_renegotiation`, `decideRentRenegotiationForState` (`lease-engine.ts:1934`) | source-verified + local-static-check |

## Gates

- **Exposed:** ⚠️ — notice/terminate/request are exposed; decide is not.
- **Reachable:** ⚠️ — `decide_rent_renegotiation` requires args the provider
  cannot send (PTF-03).
- **Executed:** pass for notice/renew/terminate; fail for decide.
- **Effective:** ❌ — terminated possession is not released (PTF-01); renewal
  changes current installments (PTF-06).
- **Observable/recoverable:** ⚠️ — status shows notice/termination; early
  termination settlement has no enabling tool.
- **Settled/durable:** ❌ — terminated lease's parcel/field persists and remains
  farmable; no invariant flags it.
- **Repeatable:** ❌ — a tenant can farm a terminated field indefinitely.

## Status

- Evidence class: `source-verified` + `local-static-check`.
- Outcome: not fully functional; Critical possession leak; runtime not
  re-probed.

**Post-remediation (2026-12-31):** terminated leases release their parcel and field (PTF-01), `decide_rent_renegotiation` is reachable (PTF-03), and the renewal rent is deferred to the next term (PTF-06). See [findings-and-fixes.md#Implementation status](findings-and-fixes.md).
