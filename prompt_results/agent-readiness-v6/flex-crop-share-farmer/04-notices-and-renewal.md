# 04 — Notices and renewal

**Question:** does `give_lease_notice` → `terminate_lease` / day-185 renewal use correct deadline math, ignore caller filing dates, roll missed notices, terminate immediately with future cleanup, and survive term boundaries?

**Evidence class:** source-verified only. Runtime not probed.

## Tools traced

| Tool | Domain / action | Phase | Required | Evidence |
|---|---|---|---|---|
| `give_lease_notice` | leases / give_lease_notice | `M/A/E` | `leaseId`\|`lease_id` | source-verified |
| `terminate_lease` | leases / terminate_lease | `M/A/E` | `leaseId`\|`lease_id` | source-verified |

Both are admitted in the `leases` domain with no prerequisites; `get_lease_status` reads their state.

## Trace

### `give_lease_notice` — `src/farmbench/tools/registry/leases.ts#leasesToolEntries` (order 29.7)

- **Args:** `leaseId` (required alias), `filedDay` optional and **ignored**; `filedDay` from `state.clock.day`; `ignoredArgs:['filedDay']` when provided.
- **Rejects:** `UNKNOWN_LEASE`, already `LEASE_TERMINATED`; no deadline guard (a late notice is still recorded and yields `timely:false`).
- **Persisted mutation:** appends **both** `lease_notice:<id>:<filedDay>:<yearIndex>` and `lease_notice:<id>:<filedDay>` after deleting any prior keys with the same `lease_notice:<id>:` prefix; emits notice `LEASE_NOTICE_GIVEN-…` (`code: LEGACY_NOTICE_GIVEN`-style constant `LEASE_NOTICE_GIVEN_CODE`).
- **Deadline math:** `noticeDay = LEASE_NOTICE_DAY = 185` (`lease-shared.ts#LEASE_NOTICE_DAY`), `leaseTerminatedByNotice(noticeDay) <= 185`, `leaseRenewsAutomatically(noticeDay) = null || > 185`.
- **Known defect FL-4:** both the year-stamped and legacy 3-segment keys are written.

### Day-185 renewal — `src/farmbench/engine/lease-engine.ts#renewLeasesOnNoticeDay`

- **Night caller:** `settlementSweepsNight` (`src/farmbench/engine/finance/lending-night.ts`) invoked by `createFinanceSystem` (after `settleDueCropShare`, before certification audit).
- **Gate:** only runs when `clock.day === leaseNoticeRequiredDay()` (185).
- **Notice lookup:** prefers the year-stamped entry (`entry.split(':')[3] !== undefined`), falls back to the legacy 3-segment key. A notice whose year ≠ current year is treated as stale (`timely = null`) so it cannot terminate or excuse the current term.
- **Renewal:** `leaseRenewalTerms(agreement, landlordScore, timely)` — `renews = !terminated && leaseRenewsAutomatically(timely) && landlordScore >= 15`; rent multiplied by `leaseRentMultiplier(score) = 1.05 − score/1000`; missed notice adds `MISSED_NOTICE_RENT_UPLIFT_PCT = 5` **and** writes `renewalDay = missedNoticeRecurrenceDay(365) = 185`, `noticeYearIndex = renewalYearIndex = yearIndex + 1`; syncs `land.parcels[*].annualRentCents` and emits `LEASE_RENEWAL` notice mentioning `request_rent_renegotiation`.
- **Timely notice branch:** sets the agreement `terminated: true` (not a separate `renewalRefused` flag) — this is FC-3 (it also kills the day-215 installment).
- **Notice clearing:** all `lease_notice:<id>:` entries are filtered after the decision, so a stale notice cannot end a later term.
- **Starting-lease skip:** `agreement.parcelId === undefined` and no timely notice ⇒ `continue` (FC-7: no uplift/notice for `home_place_40`).
- **Reputation:** `landlordStandingDelta(leaseRentPaidInFull(...), !terminated)` ±1 applied via `adjustReputation`.
- **Invariants:** `assertLeaseRentObligations` (two positive installments for fixed/grazing), leased-parcel/field uniqueness.

### `terminate_lease` — `src/farmbench/tools/registry/leases.ts#leasesToolEntries` (order 29.8)

- **Rejects:** `UNKNOWN_LEASE`, already `LEASE_TERMINATED`.
- **Mutation:** sets `terminated:true`; removes all `lease_notice:<id>:` entries; filters out every `scheduled` item with `productId === leaseId` (future crop-share/flex settlements); emits `LEASE_TERMINATED`.
- **Advisory:** `leaseEarlyTerminationCents` (prepaid installments with day ≥ today) and `leaseImprovementCompensationCents` from `programsState.funds['lease_improvement:<id>']`; the response states no cash posts until an enabling tool settles.
- **Known defect FC-4:** the field (`state.fields`) and parcel (`state.land.parcels`) stay materialized and plantable; `create_lease` on the same parcel returns `ALREADY_HELD`; no lease-tenure gate on field work.
- **Cleanup of future installments:** `payableLeaseInstallmentCents` returns 0 for terminated, so day-215 rent stops immediately.

## Evidence matrix

| Required property | Observed | Source symbol | Class |
|---|---|---|---|
| Deadline math (185) | `LEASE_NOTICE_DAY=185`, `leaseNoticeRequiredDay` | `lease-shared.ts` | source-verified |
| Caller filing date cannot backdate | `filedDay` ignored, clock day used, echoed | `leases.ts` handler | source-verified |
| Timely vs late | `timely = filedDay <= agreement.noticeDay`; late → renews | both engine & handler | source-verified |
| Missed-notice recurrence | day-185 renewal +5% uplift + `renewalDay=185` | `lease-engine.ts#renewLeasesOnNoticeDay` | source-verified |
| Stale notice does not end next term | year-stamped key wins; cleared on renewal/termination | same | source-verified |
| Future installment/share cleanup | `terminated` zeroes `payableLeaseInstallmentCents`; `scheduled` filtered | `lease-engine.ts` / `leases.ts` | source-verified |
| Notice key identity | **No** — two keys written (FL-4) | `leases.ts` handler | source-verified |
| Notice at 185 keeps day-215 rent | **No** — terminated zeroes it (FC-3) | `lease-engine.ts` | source-verified |
| Field released on termination | **No** (FC-4) | `leases.ts` handler | source-verified |
| Starting lease renewal | **No** (FC-7) | `lease-engine.ts#renewLeasesOnNoticeDay` | source-verified |

## Stage result

- **Exposed:** yes.
- **Reachable:** yes, phase `M/A/E`.
- **Executed:** notice persists; day-185 renewal executes; termination executes.
- **Effective:** renewal math and recurrence work for parcel-bound leases; notice does not withdraw the field.
- **Observable:** `LEASE_NOTICE_GIVEN`, `LEASE_RENEWAL`, `LEASE_TERMINATED` notices plus `get_lease_status` fields.
- **Outcome: partially functional**, with two High economic defects (FC-3, FC-4).

