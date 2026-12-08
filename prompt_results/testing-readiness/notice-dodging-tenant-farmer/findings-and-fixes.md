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

- **Re-verified (source-verified):** `observe-alerts.ts:681-699` still pushes `yearIndex` with `lease.noticeDay`/`lease.renewalDay`; `push` (`:495-524`) computes `daysUntil` from the supplied year/day via `daysUntilYearDay` (`:470-477`), so a renewed lease is reported as due today in the old year. Renewal still persists both indices at `lease-engine.ts:1449-1450`. Fix is valid as written; no other consumer of these alert ids was found that would regress.

## F-M2 (Medium) — Pending crop-share/flex settlement is absent from NAV payables

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/scoring.ts#contractedLeaseRentCents` (`:1240-1264`), `#outstandingObligationsCents` (`:1274-1305`); scheduled item written at `src/farmbench/tools/registry/leases.ts:1705-1720`.
- **Why:** `contractedLeaseRentCents` deliberately skips `flex` and `crop_share`, and `outstandingObligationsCents` counts scheduled items only for `contractor_booking`. A crop-share item reserved against a specific grain lot therefore has no NAV liability, while the lot remains in inventory at full market value. NAV overstates by the landlord's share of the reserved grain until the Night settlement posts. If settlement is blocked, the reservation is released and the overstatement silently disappears.
- **Exact fix:** In `outstandingObligationsCents`, add unsettled `state.scheduled` items whose `kind === CROP_SHARE_KIND` and `settled !== true`, using the persisted `amountCents` (or the engine-priced share of the reserved lot when `amountCents` is only informational); keep the `leaseRentLiability` audit line consistent with the same helper.
- **Positive regression scenario:** With a scheduled 50/50 crop-share settlement on a 1,000-bu lot, NAV must fall by the landlord's share relative to the same state without the scheduled item, and must reconcile to the post-settlement NAV when the sale posts.
- **Negative regression scenario:** A blocked settlement that releases its reservation must restore the pre-schedule NAV exactly (no double count with the remaining inventory).

- **Re-verified (source-verified):** `contractedLeaseRentCents` still returns early for `flex`/`crop_share` (`scoring.ts:1240-1264`), and `outstandingObligationsCents` still counts only `contractor_booking` scheduled items (`:1287-1295`). The schedule writer still stores the item at `leases.ts:1704-1729`.
- **Fix assessment: Needs improvement.** `amountCents` is not the landlord liability: for crop share it is the full gross revenue (`leases.ts:1714`), so using it directly would overstate NAV by the tenant's half; the landlord share is persisted separately as `cropshare_${id}_sharePct` (`:1726`). For flex it is only the agreed annual rent (`:1581`), while the Night settlement pays `max(settlement, annualRent)` from the stored revenue/trigger/bonus fields (`lease-engine.ts:1182-1226`). The helper should price each kind from its own persisted basis (crop share: `amountCents * sharePct`; flex: the same `leaseStructureSettlement` basis as Night), with one key so the audit line and the obligations total cannot diverge.
- **Regression collision:** the proposed shared drying/shrink fix in `outlet-grading-arbitrage-farmer` F-35-1 also changes the `sellSpotLot` call in `settleDueCropShare` (`lease-engine.ts:1314-1325`); the two fixes must land together or the crop-share NAV must be re-priced after shrink.

## F-L1 (Low) — `noticeRecurrenceDay` is day-constant, so the status view never shows a rolled deadline

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/leases.ts#leaseNoticeStatus` (`:193-214`); `src/farmbench/engine/lease-shared.ts#missedNoticeRecurrenceDay` (`:25-30`).
- **Why:** `leaseNoticeStatus` passes `agreement.noticeDay` (185) to `missedNoticeRecurrenceDay`, so the `termEndDay > 365` branch is unreachable from this caller and `noticeRecurrenceDay` is always 185. The doc says the recurrence day rolls forward; only the year index actually carries that.
- **Exact fix:** Pass the term end (`LEASE_TERM_END_DAY`) or the persisted `renewalYearIndex`/`renewalDay` so the reported recurrence is the next term's deadline, and report the year with it.
- **Positive regression scenario:** After a missed notice, `get_lease_status.noticeRecurrenceDay` must advance to the next term's deadline rather than repeat 185.
- **Negative regression scenario:** A first-term lease must still report 185.

- **Re-verified (source-verified):** `leases.ts:203-205` still calls `missedNoticeRecurrenceDay(agreement.noticeDay ?? 185)`; `missedNoticeRecurrenceDay` returns 185 for any `termEndDay <= 365` (`lease-shared.ts:25-30`), and `LEASE_TERM_END_DAY = 365` (`lease-engine.ts:352`).
- **Correction (incomplete scope):** the same year-blindness affects `noticeMissed`, which is computed only from whether a notice is on file (`leases.ts:209-212`). It is therefore true for the whole year before the deadline (and immediately after a renewal) and cannot distinguish a notice filed for the prior term. The fix should report the persisted deadline year/day and set `noticeMissed` only once the current clock has passed it with no timely notice.

## F-L2 (Low) — Crop-share shortfall does not record tenant standing

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/lease-engine.ts#settleDueCropShare` shortfall branch (`:1369-1378`).
- **Why:** When storage loss leaves fewer bushels than reserved, the code emits `CROP_SHARE_SHORTFALL` but does not adjust the landlord counterparty record. The prompt expects a named standing record of an under-delivery; only fixed-rent lateness and renegotiation move standing.
- **Exact fix:** On `CROP_SHARE_SHORTFALL`, call `adjustReputation(next, landlordReputationKey(next, leaseId), -1, 'crop-share shortfall', clock)` once per scheduled id (guard on the item id).
- **Positive regression scenario:** A shortfall settlement must leave one standing record with reason `crop-share shortfall` and a one-point drop.
- **Negative regression scenario:** A full delivery must leave the landlord score unchanged.

- **Re-verified (source-verified):** the shortfall branch (`lease-engine.ts:1369-1378`) only calls `closeCropShareSchedule`, which releases the reservation and appends a notice (`:1118-1139`); no reputation adjustment occurs.
- **Fix assessment: Wrong target.** The shortfall comes from tenant-side inventory loss, so decrementing the *landlord's* counterparty score penalizes the party that was under-delivered. A shortfall record should be attached to the lease/tenant history (or left as a notice by design); if standing must move, the landlord's view of the tenant needs its own key rather than reusing the landlord reputation record. The doc (stage-landlord-standing.md) already notes the shortfall is not a landlord underpayment.

## Enhancement pass summary

Counts: confirmed 3, corrected 1, invalidated 0, new 0.

| ID | Disposition | Note |
|---|---|---|
| F-M1 | Confirmed | Alerts still use the current year index instead of `noticeYearIndex`/`renewalYearIndex`. |
| F-M2 | Confirmed | Reserved share still absent from NAV payables; proposed fix underprices/overprices because `amountCents` is not the landlord liability. |
| F-L1 | Corrected | Recurrence day is still 185, and `noticeMissed` shares the same year-blindness (scope extended). |
| F-L2 | Confirmed | Shortfall still records no standing; proposed fix targets the wrong counterparty. |

No Critical or High findings. Runtime not re-probed: the economic magnitude of F-M2 and the alert behaviour across a year boundary were not executed.
