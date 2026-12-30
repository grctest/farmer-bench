# Stage 7 — Profit and repeatability

## Verdict

**Technical support: partially functional.** **Economic viability: not
established** (source-verified, no runtime probe).

The full-cycle path is wired: enroll → duty notice → honour or breach →
expiry/termination → ledger and NAV settlement → next-year re-enrollment. The
cash is booked once and the NAV memo bucket is excluded from `total`, so there
is no double count. The gaps that keep the loop from being clean are CF-01
(partial acres stay croppable), CF-02 (early-exit payout), CF-04 (day-365 duty
escape), CF-05 (enroll over a standing crop) and CF-07 (breach notice enabling
tool).

## Evidence matrix

| Gate | Tool / action | Registration / availability | Handler → engine | Night caller | Persisted / invariant | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|
| Complete cycle | `enroll_land_enterprise` → `honour_land_enterprise_duty` → `terminate_land_enterprise` or expiry | M/A/E for mutations; status `*` | engine functions above | `events` night → `advanceLandEnterpriseNight` | enrollments + cycles + duties; invariant `assertLandEnterpriseState` in `assertStateInvariants` | `gov_payments`/`other_income` credit; `cash` debit | `enrollLandEnterprise`, `honourLandEnterpriseDuty`, `terminateLandEnterprise`, `advanceLandEnterpriseNight` | source-verified |
| Payment once | — | — | posting once-key `land-payment:<id>` | no rebooking on Night | one posting | `cash` increases; `finance.cashCents` derived from ledger | `postLedgerEntry` onceKey | source-verified |
| NAV recognition | `get_nav_breakdown` / `computeDetailedNav` | prev-read | raw sums `landEnterprise = landEnterpriseNavBucket(state).valueCents` | — | — | `breakdown.landEnterpriseReceivable` at par **excluded** from `total` (`scoring.ts:1071-1092`), since the payment is already in `cash` | `landEnterpriseNavBucket`, `assembleNav` (`scoring.ts:992`) | source-verified |
| Basis label | — | — | `NAV_BUCKET_BASES.landEnterpriseReceivable = 'par'` | — | — | `reconcileNavBreakdown` excludes it from expected total (consistent) | `NAV_BUCKET_BASES`, `reconcileNavBreakdown` | source-verified |
| Invariant survival | — | — | — | — | `assertLandEnterpriseState` runs in `assertStateInvariants` (`invariants.ts:162`) and after each mutation (`dispatcher.ts:1660`) | — | `assertLandEnterpriseState` (`invariants-extra.ts:2189`) | source-verified |
| Repeatability | re-enroll next year | allowed after expiry | `sweepExpiredLandEnterprises` frees the field; new `cycle` year not blocking | year boundary | new id from sequence high-water | new payment posts | `sweepExpiredLandEnterprises`, `nextLandEnrollmentSequence` | source-verified |
| Harvest contradicts stop | `harvest_field` | no `enterpriseUse` gate | partial enrollments and pre-enrollment stands can be harvested | — | — | — | `registry-work-order-harvest.ts:585` | source-verified |

## Trace

1. On day 1 an agent calls `enroll_land_enterprise` with `field_id:F-001`,
   `kind:conservation_easement`, `acres:40`. The engine computes
   `round(40 * 6500 * 365/365) = 260,000 c`, posts `gov_payments` credit /
   `cash` debit with once-key `land-payment:<id>`, writes
   `field.enterpriseUse='conservation_easement'`, and adds a day-120 duty.
2. `get_land_enterprise_status` returns the enrollment, duty, band and a clawback
   preview of `52,000 c`.
3. The agent honours the duty before day 120; the acknowledgement persists and a
   notice is appended.
4. At day 365 night (completedClock year 1, day 1) `advanceLandEnterpriseNight`
   sweeps the expired year-0 enrollment and frees the field.
5. NAV: `cash` reflects the 260,000 c (plus any fees/costs). The engine also
   computes `landEnterpriseReceivable = 260,000 c` as a memo line, but
   `assembleNav.total` excludes it; `reconcileNavBreakdown` still balances.
6. A second year can enroll the field again (new id, new payment).

## Technical vs economic result

- **Technical support**: registration, dispatch, schema, phase gating,
  observation, Night settlement, invariants and NAV all exist and are
  consistent. The honest full-year cycle executes end-to-end in source.
- **Economic viability**: not demonstrated. A single canonical field (40 ac)
  yields at most 260,000 c/yr for an easement (2.6% of opening cash) and the
  published band is far below calibrated crop returns (cash rent 24,500–33,000
  c/ac/yr; top-20% net farm income 12,000–18,000 c/ac/yr). A pure
  conservation-lease season is unlikely to clear fixed costs/depreciation; the
  economically dominant path is the CF-02 early-exit double-dip.
- **Runtime**: no fixed-seed 365-day run was executed, so no terminal NAV,
  profit or harvest outcome is claimed.
