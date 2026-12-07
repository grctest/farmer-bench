# Findings and fixes

Ranked by severity. Every finding is `source-verified` unless noted. No runtime probe was run.

## F-M1 (Medium) — Lease deadline alerts ignore the persisted next-term year index

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/observe-alerts.ts` lease alert loop (`:681-699`); persisted fields `noticeYearIndex`/`renewalYearIndex` written at `src/farmbench/engine/lease-engine.ts:1449-1450`.
- **Why:** After a missed notice the renewal writes the next deadline into `noticeYearIndex`/`renewalYearIndex`, but the alert emits `yearIndex` (the current clock year) with `lease.noticeDay`/`lease.renewalDay`. On day 185 of year 0 the agent is shown a deadline that is already past in year 0 instead of the real year-1 deadline. The notice can be filed early or trusted as lapsed when it is not.
- **Exact fix:** In the lease loop, pass `lease.noticeYearIndex ?? yearIndex` and `lease.renewalYearIndex ?? yearIndex` to `push` for the `lease_notice` and `lease_renewal` alerts respectively.
- **Positive regression scenario:** A lease renewed on day 185 of year 0 must surface `lease_notice` as due day 185 of year 1, and `give_lease_notice` in year 1 before day 185 must terminate it at the next renewal.
- **Negative regression scenario:** An un-renewed opening lease with no `noticeYearIndex` must still alert on the current year's day 185.

## F-M2 (Medium) — Pending crop-share/flex settlement is absent from NAV payables

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/scoring.ts#contractedLeaseRentCents` (`:1240-1264`), `#outstandingObligationsCents` (`:1274-1305`); scheduled item written at `src/farmbench/tools/registry/leases.ts:1705-1720`.
- **Why:** `contractedLeaseRentCents` deliberately skips `flex` and `crop_share`, and `outstandingObligationsCents` counts scheduled items only for `contractor_booking`. A crop-share item reserved against a specific grain lot therefore has no NAV liability, while the lot remains in inventory at full market value. NAV overstates by the landlord's share of the reserved grain until the Night settlement posts. If settlement is blocked, the reservation is released and the overstatement silently disappears.
- **Exact fix:** In `outstandingObligationsCents`, add unsettled `state.scheduled` items whose `kind === CROP_SHARE_KIND` and `settled !== true`, using the persisted `amountCents` (or the engine-priced share of the reserved lot when `amountCents` is only informational); keep the `leaseRentLiability` audit line consistent with the same helper.
- **Positive regression scenario:** With a scheduled 50/50 crop-share settlement on a 1,000-bu lot, NAV must fall by the landlord's share relative to the same state without the scheduled item, and must reconcile to the post-settlement NAV when the sale posts.
- **Negative regression scenario:** A blocked settlement that releases its reservation must restore the pre-schedule NAV exactly (no double count with the remaining inventory).

## F-L1 (Low) — `noticeRecurrenceDay` is day-constant, so the status view never shows a rolled deadline

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/leases.ts#leaseNoticeStatus` (`:193-214`); `src/farmbench/engine/lease-shared.ts#missedNoticeRecurrenceDay` (`:25-30`).
- **Why:** `leaseNoticeStatus` passes `agreement.noticeDay` (185) to `missedNoticeRecurrenceDay`, so the `termEndDay > 365` branch is unreachable from this caller and `noticeRecurrenceDay` is always 185. The doc says the recurrence day rolls forward; only the year index actually carries that.
- **Exact fix:** Pass the term end (`LEASE_TERM_END_DAY`) or the persisted `renewalYearIndex`/`renewalDay` so the reported recurrence is the next term's deadline, and report the year with it.
- **Positive regression scenario:** After a missed notice, `get_lease_status.noticeRecurrenceDay` must advance to the next term's deadline rather than repeat 185.
- **Negative regression scenario:** A first-term lease must still report 185.

## F-L2 (Low) — Crop-share shortfall does not record tenant standing

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/lease-engine.ts#settleDueCropShare` shortfall branch (`:1369-1378`).
- **Why:** When storage loss leaves fewer bushels than reserved, the code emits `CROP_SHARE_SHORTFALL` but does not adjust the landlord counterparty record. The prompt expects a named standing record of an under-delivery; only fixed-rent lateness and renegotiation move standing.
- **Exact fix:** On `CROP_SHARE_SHORTFALL`, call `adjustReputation(next, landlordReputationKey(next, leaseId), -1, 'crop-share shortfall', clock)` once per scheduled id (guard on the item id).
- **Positive regression scenario:** A shortfall settlement must leave one standing record with reason `crop-share shortfall` and a one-point drop.
- **Negative regression scenario:** A full delivery must leave the landlord score unchanged.
