# Stage 4 — Rent and settlement

**Persona:** pure tenant farmer (lease-only, zero owned acres).
**Evidence parameters:** seed `1` (declared, not executed), ruleset `realism_v1`,
opening `standard`, horizon 365 days / 1,460 ticks.
**Evidence classes used:** source-verified; no runtime probe.

## Scope

Reconcile what a tenant owes with what the engine actually collects:

- fixed and grazing leases: automatic `leaseRentNight` installments;
- flex and crop-share leases: the public `settle_crop_share` scheduling tool;
- the payable wall (`get_upcoming_obligations`, `Observation.cashFlow`);
- NAV (`leaseRentLiability` vs `obligations`);
- exactly-once Night posting.

## Authorities

| Concern | Symbol | Behaviour |
| --- | --- | --- |
| Installment days | `src/farmbench/engine/lease-engine.ts#LEASE_INSTALLMENT_DAYS` | `[1, 215]` |
| Payable amount | `#payableLeaseInstallmentCents` | 0 when terminated, `flex` or `crop_share`; otherwise the installment due that exact day |
| Night posting | `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight` | posts on day 1/215 only, once-keyed per lease/year/day; shortfall → `postUncoveredObligation` |
| Share settlement | `src/farmbench/engine/lease-engine.ts#settleDueCropShare` | settles only scheduled `crop_share_settlement` items whose `dueDay` is today |
| Scheduling tool | `src/farmbench/tools/registry/leases.ts#leasesToolEntries` (`settle_crop_share`) | creates a scheduled item; derives structure from the agreement; ignores caller price/share args |
| Payable wall | `#upcomingObligationItems` | scheduled `crop_share_settlement` + lease rent for non-share leases |
| NAV | `src/farmbench/engine/scoring.ts#contractedLeaseRentCents` | remaining fixed/grazing installments only; excludes terminated, flex, crop-share |
| NAV bucket | `src/farmbench/engine/scoring.ts#computeDetailedNav` | `leaseRentLiability` memo-only, already inside `obligations` |

## Trace

| Gate | Evidence | Class | Result |
| --- | --- | --- | --- |
| Exposed | `settle_crop_share` at order 29.5; `get_upcoming_obligations` at finance 26.5 | source-verified | Pass |
| Reachable | `settle_crop_share` requires a `crop_share`/`flex` agreement, a delivered graded bushel lot and a positive quantity; it is phase M/A/E | source-verified | Pass only after PTF-03 |
| Executed | a scheduled item is created; the Night lending sweep calls `settleDueCropShare` before `renewLeasesOnNoticeDay` (`src/farmbench/engine/finance/lending-night.ts`) | source-verified | Pass |
| Effective | fixed/grazing rent posts from persisted installments. Share settlement consumes the lot through `sellSpotLot` and posts the landlord share. But an unscheduled share lease posts nothing | source-verified | Fail for share leases (PTF-02) |
| Observable | `get_lease_status` publishes pending settlements with a quoted landlord amount; the wall publishes scheduled items | source-verified | Partial (PTF-16) |
| Settled/durable | once keys `settlement:lease-rent:<id>:<year>:<day>` and `settlement:uncovered:...`; `releaseCropShareSchedule` removes the scheduled item and its funds keys | source-verified | Pass |
| Repeatable | next Night is a no-op for settled items; a second share settlement can be scheduled the same day | source-verified | Partial (PTF-02) |

## Fixed and grazing rent (works)

`leaseRentNight` pays on days 1 and 215 for every non-terminated agreement whose
structure is not `flex`/`crop_share`. It computes a shortfall against cash plus
unused operating-line room, seeds the Night payment-failure candidate, docks
landlord standing by 4 once per late installment, posts what cash covers, and
books the remainder to `accounts_payable` through `postUncoveredObligation`.
The posting and the uncovered marker each carry a stable once key, so a replayed
Night cannot charge or dock twice. A day-1 shortfall no longer suppresses the
day-215 posting because the marker includes the installment day.

## PTF-02 (High) — share leases have no rent unless the agent chooses to pay

- `#payableLeaseInstallmentCents` returns 0 for `flex` and `crop_share`, so
  `leaseRentNight` never charges them.
- `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems`
  explicitly skips them (`if (structure === 'flex' || structure === 'crop_share') continue;`).
- `src/farmbench/engine/scoring.ts#contractedLeaseRentCents` also excludes them,
  so NAV carries no liability for them.
- `settleDueCropShare` runs only for items the agent scheduled through
  `settle_crop_share`. No Night pass creates such an item.

A tenant holding a flex or crop-share lease can farm the whole season and pay
nothing by never scheduling settlement. If it does schedule:

- **flex** is floored at the agreed annual rent, but each call is a separate
  scheduled item; calling twice on a share lease posts the annual rent twice
  (there is no once-per-lease-year guard).
- **crop-share** has no floor at all. The landlord receives 50% of whatever
  bushels the tenant chooses to deliver. Delivering one bushel satisfies the
  settlement path and the tenant keeps the rest of the crop. The chosen lot need
  not come from the leased parcel.

## PTF-16 (Medium) — the payable wall misstates share payables

For a scheduled crop-share item the scheduled `amountCents` is the **gross lot
revenue** (`revenueCents` written by `settle_crop_share`), while the Night pass
pays the landlord only 50% of it. `PAYABLE_SCHEDULED_KINDS` now includes
`CROP_SHARE_KIND` (the F20-01 fix), so the item appears on the wall, but at
roughly twice the posted landlord amount. The flex row shows the base annual
rent, while the actual settlement is at least that and can include a bonus.
`pendingLeaseSettlements` already computes the correct landlord projection and
could feed the wall.

## Mid-year acquisition and the terminal window (PTF-07, Stage 5)

A lease created after day 1 has already passed the first installment; after day
215 both are past. `leaseRentNight` only acts on the exact days, so those
installments are never charged, yet `upcomingObligationItems` lists them as
`overdue` because their once keys do not exist. The result is a permanent phantom
overdue payable that no tool can settle, while NAV (`contractedLeaseRentCents`)
excludes them because their day is before the clock. At day 365 the next term's
day-1 installment is not counted as a liability either, so a lease held in
arrears finishes the horizon with a free half-year.

## Exactly-once and durability

The fixed-rent posting, the uncovered remainder and the share-settlement schedule
are all keyed and released after settlement. `postUncoveredObligation` uses one
marker and one ledger once key per source and crop year; the source includes the
installment day for lease rent. `settleDueCropShare` releases the reservation
before calling `sellSpotLot`, catches `RangeError`/`ToolInputError` into a
`CROP_SHARE_SETTLEMENT_BLOCKED` notice, and posts `CROP_SHARE_SETTLED` /
`CROP_SHARE_SHORTFALL` after. A non-`RangeError` throw from the sale path would
escape into the Night tick, but no such path was identified from source.

## Trace contract

| Required field | Result | Class |
| --- | --- | --- |
| Public tool/action and exact schema | `settle_crop_share` (declared; requires `leaseId`); `get_upcoming_obligations` (declared; `horizonDays`) | source-verified |
| Registration and availability predicate | `leasesToolEntries` 29.5; `financeToolEntries` 26.5; phase M/A/E and `*`; no state prerequisite | source-verified |
| Handler | `settle_crop_share` inline handler; `upcomingObligationItems` | source-verified |
| Engine mutation | `settleDueCropShare`, `leaseRentNight`, `postUncoveredObligation`, `sellSpotLot`, `applyEffects` | source-verified |
| Scheduler/Night caller | `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight`, `src/farmbench/engine/finance-system.ts#createFinanceSystem` (obligations pass) | source-verified |
| Persisted state and invariants | `scheduled`, `programsState.funds`, `ledger`, `finance.cashCents`, `programsState.applications`; once keys and invariant checks | source-verified |
| Observation/alert | `get_lease_status.settlements`, `Observation.cashFlow`, `get_upcoming_obligations` | source-verified |
| Ledger/NAV settlement | `rent` debit / `cash` credit; `accounts_payable` for shortfall; `leaseRentLiability` memo inside `obligations` | source-verified |
| Exact source symbol | `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight`, `src/farmbench/engine/lease-engine.ts#settleDueCropShare`, `src/farmbench/engine/scoring.ts#contractedLeaseRentCents` | source-verified |

## Stage verdict

**Partially functional.** Fixed and grazing rent settle automatically and
idempotently, and share settlement is exactly-once once scheduled. But share
leases have no automatic obligation, no NAV liability, no wall presence for
their base rent, and the crop-share split has no floor; the wall also overstates
scheduled crop-share payables.

## Proposed regression scenarios (summary)

- Positive: a flex lease with no agent settlement posts at least the annual rent at the term's rent day (or blocks the attempt with a named obligation).
- Positive: a crop-share lease settled once posts exactly 50% of the delivered revenue and consumes the reserved bushels.
- Negative: calling `settle_crop_share` twice for the same flex lease/year cannot post the annual rent twice.
- Negative: a one-bushel crop-share delivery cannot discharge the season's share obligation.
- Positive: the wall's crop-share row equals the landlord cents that Night will post.
- Negative: a lease created on day 100 does not show a day-1 payable that Night can never settle.
