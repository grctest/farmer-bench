# Findings and fixes

Ranked by severity. Every finding is `source-verified` against the current tree; no runtime probe was run.

## F-M1 (Medium) — Lease deadline alerts ignore the persisted next-term year index

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/observe-alerts.ts` lease alert loop (`:704-722`); persisted fields `noticeYearIndex`/`renewalYearIndex` written at `src/farmbench/engine/lease-engine.ts:1662-1663`.
- **Why:** after a missed notice the renewal writes the next deadline into `noticeYearIndex`/`renewalYearIndex`, but the alert emits the current clock `yearIndex` with `lease.noticeDay`/`lease.renewalDay`. On day 100 of year 1 the agent is shown a deadline that already passed in year 0 instead of the real year-1 deadline. The notice can be trusted as lapsed when it is not, or filed against the wrong term.
- **Exact fix:** in the lease loop, pass `lease.noticeYearIndex ?? yearIndex` and `lease.renewalYearIndex ?? yearIndex` to `push` for the `lease_notice` and `lease_renewal` alerts.
- **Positive regression scenario:** a lease renewed on day 185 of year 0 must surface `lease_notice` as due day 185 of year 1, and a notice filed in year 1 before day 185 must terminate it at the next renewal.
- **Negative regression scenario:** an un-renewed opening lease with no `noticeYearIndex` must still alert on the current year's day 185.

## F-M2 (Medium) — Pending crop-share/flex settlement is absent from NAV payables

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/scoring.ts#contractedLeaseRentCents` (`:1541-1565`), `#outstandingObligationsCents` (`:1575-1606`); scheduled item written at `src/farmbench/tools/registry/leases.ts:1865-1889`.
- **Why:** `contractedLeaseRentCents` deliberately skips `flex` and `crop_share`, and `outstandingObligationsCents` counts scheduled items only for `contractor_booking`. A crop-share item reserved against a specific grain lot therefore has no NAV liability, while the lot remains in inventory at full market value. NAV overstates by the landlord's share of the reserved grain until the Night settlement posts. If settlement is blocked, the reservation is released and the overstatement silently disappears.
- **Exact fix:** in `outstandingObligationsCents`, add unsettled `state.scheduled` items of kind `CROP_SHARE_SETTLEMENT_KIND` (`settled !== true`), pricing each by its own persisted basis: crop share `amountCents * cropshare_<id>_sharePct` (the item's `amountCents` is the full gross, `src/farmbench/tools/registry/leases.ts:1875`), flex the same `leaseStructureSettlement` basis as Night with the `max(..., annualRentCents)` floor (`src/farmbench/engine/lease-engine.ts:1223-1245`). Share one helper with `leaseRentLiability` so the audit line and the total cannot diverge.
- **Positive regression scenario:** with a scheduled 50/50 crop-share settlement on a 1,000-bu lot, NAV must fall by the landlord's share relative to the same state without the scheduled item, and must reconcile to the post-settlement NAV when the sale posts.
- **Negative regression scenario:** a blocked settlement that releases its reservation must restore the pre-schedule NAV exactly (no double count with the remaining inventory).

## F-L1 (Low) — `noticeMissed` is true before the notice deadline passes

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/leases.ts#leaseNoticeStatus` (`:258-262`).
- **Why:** `noticeMissed` is computed only from whether a notice is on file (`!noticeForCurrentTerm || noticeFiledDay === null/undefined || noticeFiledDay > noticeRequiredDay`). The helper has no current-day argument, so on day 1 of a term with no notice filed it reports `noticeMissed: true`, and it cannot distinguish "deadline passed" from "not filed yet". The recurrence fields are now correct (`renewalDay`/`renewalYearIndex`), so this is the remaining year/day-blindness in the status view.
- **Exact fix:** pass `state.clock.day` (and the term's deadline year) into `leaseNoticeStatus` and set `noticeMissed` only when `currentYear > termYear || (currentYear === termYear && currentDay > noticeRequiredDay)` with no timely notice on file.
- **Positive regression scenario:** on day 186 of a term with no notice, `noticeMissed` must be true; on day 100 it must be false.
- **Negative regression scenario:** a notice filed on day 185 for the current term must keep `noticeMissed` false for the rest of that term.

## F-L2 (Low) — Persisted crop-share share is never read; the split is hardcoded

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry/leases.ts:1887` writes `cropshare_<id>_sharePct`; `src/farmbench/engine/lease-engine.ts:1287` (settlement) and `:1532` (quote) use `CROP_SHARE_FIFTY_FIFTY_PCT / 100` (`src/farmbench/engine/parcel-transfers.ts:20`).
- **Why:** the scheduled item persists the share that the tool response priced (`landlordCents` at `src/farmbench/tools/registry/leases.ts:1901`), but Night settlement and the `get_lease_status` quote ignore it and use the constant. Today both are 50%, so they agree; any future non-50/50 agreement (or a change to the constant) would make the quoted/response split diverge from the posted split with no validation.
- **Exact fix:** read `cropshare_<id>_sharePct` in `settleDueCropShare` and `pendingLeaseSettlements` (guarded to `(0,1)`), falling back to the constant only when absent; or delete the persisted key and document the constant as the sole authority.
- **Positive regression scenario:** a scheduled item persisted with share 0.4 must post and quote 40% to the landlord.
- **Negative regression scenario:** a legacy item without the key must still settle at 50%.

## F-L3 (Low) — Crop-share shortfall records no standing

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/lease-engine.ts#settleDueCropShare` shortfall branch (`:1392-1400`).
- **Why:** when storage loss leaves fewer bushels than reserved, the code emits `CROP_SHARE_SHORTFALL` and releases the reservation but records nothing on any counterparty. The prompt expects a named standing record of an under-delivery; only fixed-rent lateness, renewal and renegotiation move standing.
- **Exact fix:** do not dock the landlord (the landlord was under-delivered). Record the shortfall against the tenant-side lease history, e.g. a persisted `lease:<id>:shortfall:<scheduledId>` application entry consumed by a tenant-standing key, and surface it in `get_lease_status`.
- **Positive regression scenario:** a shortfall settlement must leave one named record with the delivered/requested bushels and no change to the landlord score.
- **Negative regression scenario:** a full delivery must leave both records unchanged.

## F-L4 (Low) — Missed notice on a non-parcel lease neither renews nor rolls forward

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/lease-engine.ts#renewLeasesOnNoticeDay` (`:1620-1624`).
- **Why:** `if (agreement.parcelId === undefined && (timely === null || timely > LEASE_NOTICE_DAY)) continue;` skips pasture/grazing agreements (`pastureFieldId` set, no `parcelId`, `:87-90`) entirely on a missed notice: no renewal, no +5% uplift, no standing update, no `LEASE_RENEWAL` notice. The alert loop still shows them a notice/renewal deadline (`src/farmbench/engine/observe-alerts.ts:704-722`), so the deadline is advertised but has no consequence. Whether grazing terms intentionally expire instead of rolling is not documented in `lat.md/land-water.md#Leases`, which says a missed notice rolls forward.
- **Exact fix:** either process non-parcel agreements through the same renewal branch (parcel update already guarded by `agreement.parcelId !== undefined` at `:1667-1673`), or document and enforce the grazing-lease expiry rule and suppress the notice alert for them.
- **Positive regression scenario:** a missed notice on a pasture lease must either roll forward with the uplift or terminate at term end with a posted notice.
- **Negative regression scenario:** a parcel-backed lease must be unaffected by the change.

## Enhancement pass summary

Counts: confirmed 2, corrected 1, invalidated 1, new 3.

| ID | Disposition | Note |
|---|---|---|
| F-M1 | Confirmed | Alerts still use the current year index instead of the persisted indices. |
| F-M2 | Confirmed | Reserved share still absent from NAV payables; price each kind from its own persisted basis. |
| F-L1 | Corrected | The old recurrence-day finding is fixed (`renewalDay`/`renewalYearIndex` are read); the residual is the day-blind `noticeMissed`. |
| F-L2 | New | Persisted `sharePct` is write-only; split is hardcoded. |
| F-L3 | Confirmed | Shortfall still records no standing; the correct target is tenant-side, not the landlord. |
| F-L4 | New | Non-parcel leases are skipped on a missed notice. |

No Critical or High findings. Runtime not re-probed: the economic magnitude of F-M2 and the alert behaviour across a year boundary were not executed.
