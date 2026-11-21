# Stage 4 — Leasing

Fixed/flex/crop-share/pasture leases, rent triggers, notice/renewal, and
crop-share/auction settlement. Design intent lives in
`lat.md/land-water.md#Leases` and `lat.md/finance.md#Obligations, tax, and bankruptcy`.

> The sibling `agent-readiness/pure-tenant-farmer/` audit covers lease-only
> tenancy in depth. This document treats leasing as a leveraged expansion tool.

## Intended behavior

- `createLeaseAgreement` builds fixed, flex and 50/50 crop-share terms plus
  per-acre/per-AUM pasture leases over `LEASE_TERM_START_DAY`/`LEASE_TERM_END_DAY`
  (`lat.md/land-water.md#Leases`;
  `src/farmbench/engine/lease-engine.ts#createLeaseAgreement`,
  `#LEASE_TERM_LENGTH_DAYS`).
- Rent splits via `leaseInstallments` and settles via `leaseRentDueToday` /
  `cropShareSettlement`; specialized formulas price flex triggers, 50/50 share
  and grazing (`src/farmbench/engine/lease-shared.ts#leaseInstallments`;
  `src/farmbench/engine/parcel-transfers.ts#flexLeaseRentWithTriggerCents`,
  `#cropShareFiftyFiftyCents`, `#grazingLeaseCents`).
- Notice deadlines, renewal and missed-notice recurrence are governed by
  `leaseNoticeRequiredDay`, `missedNoticeRecurrenceDay` and `leaseRenews`
  (`src/farmbench/engine/leases.ts`), with `renegotiateLeaseRent`,
  `renewLeasesOnNoticeDay`, `settleLeaseAuction` and `settleDueCropShare`
  (`src/farmbench/engine/lease-engine.ts`).

## What works now (verified)

- The lease tool surface is exposed and real where it counts: `create_lease`,
  `lease_pasture`, `settle_crop_share`, `enroll_crp`/`unenroll_crp`
  (`src/farmbench/tools/registry/leases.ts:35,292,356,521,572`), plus
  `get_land_auctions`/`bid_on_land_auction`/`request_rent_renegotiation`
  (`registry/land-auctions.ts`) and `negotiate_lease` (`registry/community.ts`).
- Rent is a real Night payable. `upcomingObligationItems` derives installments on
  days 1 and 215 (`src/farmbench/engine/finance/obligations-night.ts:51,180-199`);
  `leaseRentNight` charges them (`:277-320`), and seed-1
  `get_upcoming_obligations {horizonDays:365}` shows the 1,350,000¢ wall.
- **`settle_crop_share` posts real money:** it schedules a `CROP_SHARE_KIND`
  item due today (`registry/leases.ts:384-502`) and Night `settleDueCropShare`
  posts the ledger and emits `CROP_SHARE_SETTLED` (`finance/lending-night.ts:93`).
- Auction rent wins create a leased parcel + farmable field + rent installments
  (`registry/land-auctions.ts:291-344`).
- **FIXED since v1 — lease notice/renewal deadlines are now visible in
  `Observation.deadlines`** for every active agreement
  (`src/farmbench/engine/observe.ts:1365-1381`). (LE-07 partial)
- `lease_pasture` prices per-acre grazing via `grazingLeaseCents`, which now has a
  production caller (`registry/leases.ts:308`).

## What is broken or missing now

- **Advertised flex/crop-share formulas remain dead (High, LE-09).**
  `flexLeaseRentWithTriggerCents` and `cropShareFiftyFiftyCents`
  (`src/farmbench/engine/parcel-transfers.ts#flexLeaseRentWithTriggerCents`,
  `#cropShareFiftyFiftyCents`) still have no callers in `src/farmbench/tools`
  (call-site audit). The live flex path is cycle scaling via
  `leaseStructureSettlement` (`lease-engine.ts:326-337`) and live crop share uses
  the full landlord input cost (`:243-251`). A lease priced from `lat.md/land-water.md#Leases`
  mis-estimates rent.
- **AUM grazing leases still persist zero rent (Blocker for pasture, LE-09).**
  With only AUM supplied, `lease_pasture` stores `acres:0,
  annualRentCentsPerAcre:0` (`src/farmbench/tools/registry/leases.ts:334-343`), so
  `createLeaseAgreement` recomputes `annualRentCents = 0`
  (`lease-engine.ts:39`) and installments `[0,0]`, even though the tool result
  advertises the real `annualRentCents` (`:348`).
- **No notice/termination tool; leases silently auto-renew (Blocker, LE-09).** No
  tool writes the `lease_notice:<leaseId>:<day>` key that renewal reads
  (`src/farmbench/engine/lease-engine.ts:951,963`); `missedNoticeRecurrenceDay`
  (`src/farmbench/engine/leases.ts:51-57`) remains a dead helper. Probe:
  `create_lease {}` created a lease with `noticeDay:185`, `renewalDay:185` and
  installments `[0,0]`, confirming the landless-liability path. Catalog leases
  (no `parcelId`) never renew (`lease-engine.ts:968-972`); parcel leases roll
  forward +365 with no notice (`:992-1017`). An agent cannot exit a bad lease.
- **Flex/crop-share rent can be double-charged (High, LE-09).** `LeaseStructure`
  is only a settlement-input type (`lease-engine.ts:253-266`); it is not
  persisted on `LeaseAgreement`. `leaseRentNight` therefore charges base
  installments for every non-terminated agreement regardless of tenancy form
  (`obligations-night.ts:277-320`), with no suppression when a flex/crop-share
  settlement also posts.
- **`leaseRentDueToday` is unwired (Medium, LE-10).** The public helper
  (`src/farmbench/engine/lease-engine.ts#leaseRentDueToday`) has no production
  callers; rent posts on hardcoded days 1/215 from `agreement.installments`.
- **No `get_lease_status` tool (Medium, LE-10).** Probe: `get_lease_status` →
  `UNKNOWN_TOOL`. The agent cannot read terms, notice day, renewal state,
  `terminated` flag or next due date except via `get_upcoming_obligations`.
- **`negotiate_lease` is a broken duplicate (Medium, LE-10).** It edits
  `annualRentCents` but not installments or parcel rent
  (`src/farmbench/tools/registry/community.ts:526-536`), so Night charges the old
  amount; `request_rent_renegotiation` is the working path. Renegotiation expiry
  never fires because requests are stored as `accepted`/`refused`, not `pending`
  (`registry/land-auctions.ts:478`).

## Exact fixes

1. **LE-09 formulas:** pick one canonical formula per tenancy form and call it
   from both the tool and Night settlement; replace the inline computations in
   `lease-engine.ts:243-251,326-337` with
   `parcel-transfers.ts#cropShareFiftyFiftyCents` /
   `#flexLeaseRentWithTriggerCents`.
2. **LE-09 AUM/double-charge:** add `structure` and a precomputed
   `annualRentCents` override to `LeaseAgreement`, set from `lease_pasture` so AUM
   leases carry a real payable; have `leaseRentNight` charge installments only
   for fixed/grazing agreements.
3. **LE-09 exit:** add `give_lease_notice`/`terminate_lease` writing the key
   `lease-engine.ts:951,963` reads; make `create_lease` resolve a `parcelId` and
   create a field (or reject without one) instead of creating a landless
   liability. Verify: notice before day 185 stops renewal and `create_lease {}`
   is rejected.
4. **LE-10:** add `get_lease_status` returning terms/notice/renewal/next due day;
   alias `negotiate_lease` to `request_rent_renegotiation` or delete it; wire
   `leaseRentDueToday` into `leaseRentNight`; store requests as `pending` until
   resolved.
