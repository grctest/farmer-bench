# Stage 3 — Lease terms and renewal (`hill_quarter_160`)

**Stage verdict: Fully functional.** Lease creation, the two installment days, day-185 renewal, missed-notice rollover, rent renegotiation with a 14-day expiry, flex/crop-share settlement and the crop-share reservation release are all live with Night callers. A missed notice is a visible deadline loss with an actionable recovery tool.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| `createLeaseAgreement` fixes `noticeDay = LEASE_NOTICE_DAY` and splits rent into `[1,215]` | source-verified | `engine/lease-engine.ts#createLeaseAgreement:236-298`, `#LEASE_INSTALLMENT_DAYS:41`, `#splitLeaseRent:306-320` |
| `LEASE_NOTICE_DAY = 185`; notice/renewal helpers live | source-verified | `engine/lease-shared.ts#leaseNoticeRequiredDay/#missedNoticeRecurrenceDay`; `lease-engine.ts:10-14,1587` |
| Rent posts on days 1 and 215 with once-keys; shortfall booked, not suppressed | source-verified | `engine/finance/obligations-night.ts:401-441` |
| `renewLeasesOnNoticeDay` and `settleDueCropShare` run on Night | source-verified | `engine/finance/lending-night.ts:44,130-131` |
| Missed notice → +5% uplift, notice names `request_rent_renegotiation` | source-verified | `lease-engine.ts#MISSED_NOTICE_RENT_UPLIFT_PCT:361`, `#renewLeasesOnNoticeDay:1630-1698` |
| Renegotiation pending with 14-day deadline; `expireRentRenegotiationsForState` live | source-verified | `lease-engine.ts#RENT_RENEGOTIATION_EXPIRY_DAYS:1075`, `#expireRentRenegotiationsForState:1861-1875`; `finance/obligations-night.ts:9,401` |
| `flexLeaseRentCents`, `cropShareSettlement`, `leaseStructureSettlement` live | source-verified | `lease-engine.ts:624-635,512-535,557-621` |
| `cropShareSettlementCents` consumed by settlement flow; early-termination/improvement quotes advisory-only | source-verified | `engine/leases.ts#cropShareSettlementCents`, `lease-engine.ts:638-684`; `tools/registry/leases.ts:2085,2099` |

## Complete trace

- **Public tool/action + exact schema.** `create_lease`, `settle_crop_share`, `get_lease_status`, `terminate_lease`, `give_lease_notice` in `leasesToolEntries`; `request_rent_renegotiation`/`decide_rent_renegotiation` in `landAuctionsToolEntries` (orders 108/108.5). `request_rent_renegotiation` requires lease-binding authority (`managerId`/`manager_id`), a `leaseId`, and optionally `proposedRentCents`/`proposedRentCentsPerAcre`; `decide_rent_renegotiation` requires `requestId` and `decision: accept|refuse` (`land-auctions.ts:681-858`). Generated closed schemas admit all handler keys including aliases (`tools/input-schema-fallbacks.json`).
- **Registration and availability predicate.** One entry per action, no prerequisites; dry-run injected for the `leases` domain. `request_rent_renegotiation`/`decide_rent_renegotiation` are phase `M/A/E` and require `hasLeaseBindingAuthority` in the handler.
- **Handler.** `request_rent_renegotiation` computes a `renegotiateLeaseRent` offer but leaves rent/standing untouched, storing a `pending` request with `decisionDueYearIndex/Day` and `enablingTool: 'decide_rent_renegotiation'` (`land-auctions.ts:736-774`). `decide_rent_renegotiation` delegates to `decideRentRenegotiationForState`, which refuses `EXPIRED`/`ALREADY_DECIDED`/`LEASE_UNAVAILABLE` without mutating rent (`lease-engine.ts:1902-1950`).
- **Engine mutation.** `createLeaseAgreement` stamps `noticeDay`, `renewalDay`, `installments`; `splitLeaseRent` handles odd totals with floor/ceil. `renewLeasesOnNoticeDay` rewrites annual rent (+5% on missed notice), updates the parcel's `annualRentCents`, clears stale notice applications, and emits `LEASE_RENEWAL` notice naming the renegotiation tool (`lease-engine.ts:1583-1715`). `settleDueCropShare` posts flex/crop-share rent via `applyEffects`, releases the reserved lot quantity, and emits `CROP_SHARE_SETTLED`/`CROP_SHARE_SHORTFALL`/`CROP_SHARE_SETTLEMENT_BLOCKED` notices (`lease-engine.ts:1160-1412`).
- **Scheduler/Night caller.** `createFinanceSystem.run` (night only) → `financialLifecyclesNight` (closes expired auctions/renegotiations) and `leaseRentNight`; the latter calls `settleDueCropShare` and `renewLeasesOnNoticeDay` via `lendingNight`, and `payableLeaseInstallmentCents` via `obligationsNight` (`finance-system.ts:144-170`; `finance/lending-night.ts:130-131`; `finance/obligations-night.ts:401-441`).
- **Persisted state and invariants.** `state.leases.agreements`, `land.parcels[].annualRentCents`, `programsState.applications`/`funds`, `landAuctions.renegotiations`, ledger, notices. `leaseIdentityConflict` prevents duplicate ids/double tenancy (`lease-engine.ts:186-216`). `assertStateInvariants` validates application deadlines/reputation seams.
- **Observation/alert.** `get_lease_status` publishes every pending settlement via `pendingLeaseSettlements` with scheduled id, due day, reserved lot and quoted landlord cents (`lease-engine.ts#pendingLeaseSettlements:1445-1484`). `leaseNoticeStatus` publishes `noticeMissed`, `noticeRequiredDay` and recurrence (`leases.ts:220-256`); `observe-alerts.ts:781-800` publishes `lease_notice` → `give_lease_notice` and `lease_renewal` → `get_lease_status`.
- **Ledger/NAV settlement.** Fixed/grazing leases pay `annualRentCents` in two installments on days 1/215; flex and crop-share settle through the scheduled path. `contractedLeaseRentCents` feeds the audited lease-rent liability line (`scoring.ts:1523-1538`) and `computeNav` excludes it from assets to avoid double count. Once-keys `settlement:lease-rent:<id>:<year>:<day>` and the uncovered-obligation key make replay idempotent.
- **Exact symbols.** `lease-engine.ts#createLeaseAgreement`, `#splitLeaseRent`, `#leaseRentDueToday`, `#leaseStructureSettlement`, `#settleDueCropShare`, `#renewLeasesOnNoticeDay`, `#expireRentRenegotiations`, `#decideRentRenegotiationForState`; `leases.ts#leaseNoticeStatus`; `land-auctions.ts#request_rent_renegotiation`/`#decide_rent_renegotiation`.

## Scope note

`leaseEarlyTerminationCents` and `leaseImprovementCompensationCents` have only quote callers at `leases.ts:2085,2099` (advisory, matching the design doc); they are not core-loop blockers. `leaseAuctionReserveCentsPerAcre` is shared with the auction path (Stage 9).
