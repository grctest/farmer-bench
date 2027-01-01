# 07 · Profit and repeatability

**Run context:** seed `--seed 1` (not executed) · ruleset `realism_v1` ·
opening `standard` · horizon 365 (year 0, day 1–365).

## Goal

Reconcile rent, inputs, labour, crop sales, liabilities and tenant NAV through
day 365; test renewal or a second lease cycle without owned land. Separate
technical support from economic viability.

## Findings summary

- Tenant NAV is computed from the same state seams as any farm:
  `computeDetailedNav` sums owned-parcel `marketValueCents` only, so leased
  acres contribute zero land value (`scoring.ts:1625`); leased parcels carry no
  `mortgageBalanceCents`. `leaseRentLiability` is reported as an audit bucket
  and excluded from the total because `outstandingObligationsCents` already
  includes `contractedLeaseRentCents` (single count).
- Day-365 accounting: `leaseRentNight` posts installments on day 1 and 215;
  crop-share/flex via `settleDueCropShare`; FSA payment on day 215; property tax
  applies only to owned acres (`property-tax.ts:31`), so a tenant pays none.
- Technical repeatability: `renewLeasesOnNoticeDay` renews the same lease id on
  day 185 and sets `renewalYearIndex = year + 1`; `nextLeaseSequenceId` gives
  unique ids for a second lease. No owned-land assumption blocks a second
  season. **However**, PTF-01 lets a terminated lease be farmed free forever,
  and PTF-02 means a mid-season lease pays only half a year's rent in the
  acquisition year — both distort any profit result.
- **Economic result: not established.** No fixed-seed 365-day run was executed.
  Source arithmetic shows the opening lease is heavily discounted
  (`STARTING_LEASE_ANNUAL_RENT_FACTOR = 0.12` → `annualRentCents 108000` on
  40 ac = $27/ac, vs the catalog $225/ac), while new parcels leased through
  `create_lease` use the full reserve rate (`leaseAuctionReserveCentsPerAcre`).
  That makes "reference profitability" non-transferable to a new tenant lease.
  Technical support and economic viability are therefore reported separately
  and the latter is **unproven**.

## Evidence matrix

| Stage action | Public tool / action & schema | Registration & availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Read tenant NAV | `get_nav_breakdown` (`observe`, `*`) | `observability.ts:1591` | read | none | n/a | reads all state | buckets incl. leases | owned land only; `leaseRentLiability` excluded | `computeDetailedNav` (`scoring.ts:2045`), `assessNavAcrossStates` (`state/nav.ts:65`) | source-verified |
| Contracted rent liability | n/a | internal | n/a | none | n/a | `contractedLeaseRentCents` sums unpaid installments | `leaseRentLiability` | single count via obligations | `contractedLeaseRentCents` (`scoring.ts:1640`), `remainingContractedLeaseRentCents` (`lease-engine.ts:476`) | source-verified |
| Second-year renewal | n/a (Night) | day 185 | n/a | renews same lease id, increments `renewalYearIndex` | `renewLeasesOnNoticeDay` | lease survives into year+1 | `LEASE_RENEWAL` notice | new installments from renewal rent | `renewLeasesOnNoticeDay` (`lease-engine.ts:1615`), `leaseRenewalTerms` (`lease-engine.ts:724`) | source-verified |
| New lease cycle | `create_lease` / `bid_on_land_auction` | M/A/E / auction window | handlers | adds new lease + field | Night rent | unique ids via `nextLeaseSequenceId` | `get_lease_status` | new lease in NAV | `nextLeaseSequenceId`, `leaseIdentityConflict` | source-verified |
| Owned-land exclusion | n/a | internal | n/a | n/a | n/a | leased parcels have no market value/mortgage | n/a | property tax on owned acres only | `property-tax.ts:31`, `scoring.ts:1625` | source-verified |
| Day-365 terminal state | n/a | season horizon | n/a | `advance_one_day`/`end_phase` horizon guard | n/a | held at horizon end | n/a | n/a | `dispatcher.ts` `horizonEndAbsoluteDay` guard | source-verified |

## Gates

- **Exposed:** pass — NAV and lease status expose tenant assets/liabilities.
- **Reachable:** pass — renewal and a second lease cycle are reachable paths.
- **Executed:** ⚠️ — cannot claim day-365 execution without a fixed-seed run.
- **Effective:** ⚠️ — NAV arithmetic is source-correct, but the termination
  exploit (PTF-01) and mid-season rent gap (PTF-02) break the rent/revenue
  equation.
- **Observable/recoverable:** pass — NAV breakdown and payable wall exist;
  PTF-02 makes the wall misleading for late-acquired leases.
- **Settled/durable:** ⚠️ — ledger/once keys are idempotent; terminated-lease
  fields persist (PTF-01).
- **Repeatable/economical:** ⚠️ — repeatable technically; economic viability
  not established.

## Status

- Evidence class: `source-verified`.
- Technical support: partially functional.
- Economic result: not established (no fixed-seed run).

**Post-remediation (2026-12-31):** the termination exploit (PTF-01), mid-season rent gap (PTF-02) and renewal rent rewrite (PTF-06) are fixed; the opening rent discount is now disclosed on the lease readout (PTF-11). See [findings-and-fixes.md#Implementation status](findings-and-fixes.md).
