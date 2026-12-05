# 20 Findings and fixes
Runtime NOT re-probed; statuses source-verified. Historical IDs are leads only.

## F20-02 High — Termination does not release possession (parcel/field)
- **Where:** `src/farmbench/tools/registry/leases.ts#terminate_lease:1814-1825` (agreement flag + scheduled drop only) and `src/farmbench/engine/lease-engine.ts#renewLeasesOnNoticeDay:1389-1396` (notice-termination same). Materialized parcel/field from create_lease (leases.ts:439-464) persist; no plant/irrigate gate on terminated lease for that parcel was found (agronomy filter agronomy.ts:1196 is restriction-scoped only).
- **Fix:** on termination (both paths) remove the leased parcel + its materialized fields (or stamp `released` and gate plant/irrigate/harvest/activate for fields whose parcelId has no active lease, returning PRECONDITION_FAILED with enablingTool `create_lease`). Also unblock ALREADY_HELD re-lease (F20-02 enables stage-07 repeat).
- **Regression (+):** terminate → parcel/fields gone (or gated), re-`create_lease` same parcel OK, rent resumes.
- **Regression (−):** terminate with standing crop → crop/field handled per published rule (harvest-before-release window or void), no silent free harvest; other parcels' fields unaffected.

## F20-03 High — Mid-year leases skip installments (free possession)
- **Where:** `src/farmbench/engine/lease-engine.ts#LEASE_INSTALLMENT_DAYS=[1,215]:39`; `engine/finance/obligations-night.ts#leaseRentNight:344` posts only on days 1/215 regardless of agreement start; agreements carry no startDay (createLeaseAgreement:168-230). Lease created day 216+ → zero rent year 1; day 2–214 → only day-215 half posts.
- **Fix:** stamp `startYearIndex/startDay` on agreement; in leaseRentNight, post a pro-rated first installment on the first Night after creation (or schedule amountCents at creation), and make `remainingContractedLeaseRentCents`/`contractedLeaseRentCents` use start/payment records not calendar days.
- **Regression (+):** lease created day 300 → pro-rated rent posts within that year; wall shows it.
- **Regression (−):** lease created day 1 → exactly two half installments, no third posting on creation night.

## F20-01 Medium — Payable wall amounts for flex/crop-share are not landlord cents (historical F20-01 revised)
- **Where:** kind filter is **fixed** (`obligations-night.ts:55` CROP_SHARE_KIND; alias lease-engine.ts:1029 = 'crop_share_settlement' market-sale-paths.ts:34). Amounts: crop-share `amountCents: revenueCents` gross (leases.ts:1642) vs `landlordCents` 50% (:1668); flex `amountCents: agreement.annualRentCents` (:1509) vs computed `landlordCents` (:1473,:1534).
- **Fix:** schedule `amountCents: settlement.landlordCents` (crop-share) and `amountCents: landlordCents` (flex, recomputed/returned value).
- **Regression (+):** 100bu @ engine price, 50% share → wall amount = landlordCents.
- **Regression (−):** flex with bonus > floor → wall = computed landlordCents, not annualRentCents; fixed leases unchanged.

## F20-04 Medium — NAV omits flex/crop-share remaining rent; paid flags calendar-derived
- **Where:** `src/farmbench/engine/scoring.ts#contractedLeaseRentCents:1248-1266` skips flex/crop_share; paid = `installmentDay < clock.day`.
- **Fix:** include flex liability at floored annualRentCents until its scheduled settlement posts (then remove via scheduled-item consumption), crop-share at expected landlord share once lot scheduled; derive paid flags from ledger rent postings/shortfall AP rather than day comparison.
- **Regression (+):** flex lease mid-year unscheduled → NAV reduced by ≥ annualRent; after Night settlement → liability gone, cash down once.
- **Regression (−):** fixed lease fully paid → NAV liability 0 and no double-count with uncovered AP from a shortfall year.

## F20-05 Medium — Parcel-less leases silently skipped by renewal
- **Where:** `src/farmbench/engine/lease-engine.ts#renewLeasesOnNoticeDay:1347-1351`: `parcelId===undefined && (no timely notice) → continue` — no renewal rent update, no notice, no termination handling for such agreements on day 185.
- **Fix:** treat parcel-less agreements identically (renew/terminate + notice); only parcel sync is conditional.
- **Regression (+):** parcel-less lease, no notice → day-185 Night renews with notice + new rent stamp.
- **Regression (−):** parcel-less lease with timely notice → terminated at renewal (with F20-02 release semantics).

## F20-06 Low — Default leaseId can collide
- **Where:** `src/farmbench/tools/registry/leases.ts:421-423` `LEASE-${agreements.length+1}`; a prior caller-supplied `LEASE-2` collides with the next default.
- **Fix:** use `uniqueId` scanning existing leaseIds (as settle_crop_share does for scheduled ids, :1460).
- **Regression (+):** create custom `LEASE-2`, then default create → distinct id. **(−):** explicit duplicate leaseId → ALREADY_* rejection, state unchanged.

## Verified not findings
Opening already zero-owned (scenario.ts:581); odd-rent split safe (splitLeaseRent:238); fixed Night shortfall/AP/standing path live (obligations-night:349-414); crop-share reservation prevents double-sell (leases.ts:1585, market-sale-paths). Historical F20-01 kind-omission: **closed in current source** (alias included) — residual amount defect tracked above.
