# Stage 4 — Notices (termination deadlines, missed-notice roll-forward, renewal)

## Intended behavior

A lease-terms tactician must hit the day-185 termination deadline: a timely notice ends the lease, while silence rolls it into another term with recomputed rent. `lat.md/land-water#Leases` names `leaseRenews`, `leaseNoticeRequiredDay`, `missedNoticeRecurrenceDay`, `renewLeasesOnNoticeDay`, `renegotiateLeaseRent` and the term start/end constants as this machinery, and `lat.md/tools#Observations` requires state-backed lease notice/renewal dates in the agent view. A missed notice should produce a well-defined next notice day, and renewal should be visible and economical.

## What works now

- `give_lease_notice` writes `lease_notice:<leaseId>:<filedDay>` in the form the renewal reader consumes and returns `timely` (`src/farmbench/tools/registry/leases.ts:714-781`; reader `src/farmbench/engine/lease-engine.ts:1025-1031`). Seed 1 filed day 100 for `home_place_40` and day 150 for `LEASE-FIX`, both `timely:true` (P7).
- `terminate_lease` sets `terminated:true`, drops that lease's scheduled share items and emits `LEASE_TERMINATED` (`src/farmbench/tools/registry/leases.ts:786-835`), and `get_lease_status` surfaces `noticeFiledDay` (`:685-706`).
- Day-185 renewal is real: `renewLeasesOnNoticeDay` honours a timely notice (`terminated:true`), otherwise applies `leaseRenewalTerms` rent and score, recomputes installments, updates parcel rent, adjusts landlord reputation, and emits `LEASE_RENEWAL` (`src/farmbench/engine/lease-engine.ts:1011-1108`). Seed 1 showed both noticed leases "refused" and terminated at day 185 (P7).
- The underlying predicate is correct: `leaseRenews`/`leaseRenewsAutomatically` return true for no notice, false for day 185, true for a late day 186 (`src/farmbench/engine/leases.ts:24-26`, `lease-engine.ts:462-467`; P11). `leaseRenewalTerms` also refuses renewal below landlord score 15 (`lease-engine.ts:480-499`).
- Both functions are wired into Night through `lending-night.ts:93-94`, and the notice/renewal deadlines are emitted in `observe.ts:1705-1721`.

## What is broken / missing now

1. **Renewal windows leave the 365-day season (F6, NEW, Medium).** On renewal, `noticeDay` and `renewalDay` are incremented by `LEASE_TERM_LENGTH_DAYS` (`lease-engine.ts:1065-1066`), so a day-185 renewal sets them to **550** (P7). In a single 365-day run the agent can never act on that next notice window. `missedNoticeRecurrenceDay(termEndDay)` separately returns `leaseNoticeRequiredDay() + termEndDay` = **370** for 185 (`src/farmbench/engine/leases.ts:51-57`; P11), a different and equally out-of-range value; it has no engine caller and is only publicly exported. The "missed-notice roll-forward" mechanic is therefore dead and internally inconsistent.
2. **The seeded lease never renews when notice is missed (F8, still-open, Low).** `scenario.ts:296-300` omits `parcelId`, and `renewLeasesOnNoticeDay` explicitly skips such agreements when no notice is on file (`lease-engine.ts:1033-1037`). In the no-notice seed-1 run, only the created crop-share lease emitted `LEASE_RENEWAL`; `home_place_40` produced no event (P7). Notices still terminate it correctly, so this is a renewal-only dead end.
3. **Deadline entries give no tool hint (F10, NEW, Low).** `lease_notice` and `lease_renewal` deadlines are pushed with `enablingTool:null` (`src/farmbench/engine/observe.ts:1705-1721`), so the agent sees the ticking date but not the tool that discharges it.
4. **Day-185 renewal applies a neutral multiplier at the default score (informational).** `leaseRentMultiplier(50)` returns 1.000, so the seed-1 renewal is "discount 0%" (P7). A discount requires landlord score above 50 (`lease-engine.ts:469-499`). This is intended calibration, not a defect, but the persona gains nothing from standing at the default.

## Exact fixes

- **F6:** represent notice/renewal day as an in-season civil day (e.g. keep `185` and advance only `yearIndex`), or clamp the bumped day to `[1,365]` and roll the overflow into `yearIndex + 1` with an explicit next-term field. Make `missedNoticeRecurrenceDay` call the same helper (or delete it) so both paths return one value; add a seed-1 day-185 probe asserting the post-renewal notice day stays within the season.
- **F8:** pass `parcelId: lease.id` to `createLeaseAgreement` in `src/farmbench/engine/scenario.ts:296-300`; probe the no-notice path for a `LEASE_RENEWAL` event and a +365-day term bump.
- **F10:** set `enablingTool:'give_lease_notice'` for the notice deadline and `'get_lease_status'` (or a renewal tool) for the renewal deadline in `observe.ts:1707-1720`.
- Preserve the tested `leaseRenews` semantics and the timely-notice termination branch; they are the parts of this stage that already work.
