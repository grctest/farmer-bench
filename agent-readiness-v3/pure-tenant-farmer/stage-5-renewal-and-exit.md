# Stage 5 — Renewal and exit

Intended behavior: an agent must be able to give timely notice, terminate a lease, and see renewals apply quoted rent and landlord standing — and missing a notice must not silently and wrongly roll a bad lease forward. `lat.md/land-water#Leases` describes `leaseNoticeRequiredDay`, `leaseRenews`, `missedNoticeRecurrenceDay`, `renegotiateLeaseRent` and renewal at the notice day.

## What works now (verified, seed 1)

- A dedicated exit path now exists. `give_lease_notice` writes the key `lease_notice:<leaseId>:<filedDay>` — exactly the format `renewLeasesOnNoticeDay` reads — and returns `timely` against `noticeDay` (P8; `src/farmbench/tools/registry/leases.ts:714-781`, `:742`; `src/farmbench/engine/lease-engine.ts:1025-1037`). This closes v1/v2 F3's writer/reader key mismatch.
- `terminate_lease` sets `terminated:true`, strips the lease's scheduled share/flex settlements, emits a `LEASE_TERMINATED` notice, and stops future `leaseRentNight` charges (P8; `leases.ts:786-835`; `obligations-night.ts:286-289`).
- `get_lease_status` reports `noticeFiledDay` by scanning the same key (`leases.ts:685-706`), so an agent can confirm a notice was recorded (P8: `noticeFiledDay:100`).
- Day-185 renewal now applies real terms: `renewLeasesOnNoticeDay` computes `leaseRenewalTerms` (which honours landlord score via `terms.renews`), applies `withLeaseAnnualRent(terms.annualRentCents)`, recomputes installments, updates the parcel's `annualRentCents`, and bumps notice/renewal days by 365 (P8 code-verified; `src/farmbench/engine/lease-engine.ts:1011-1108`, `:1041`, `:1054-1076`). A timely notice instead sets `terminated:true` (`:1078-1085`). This closes v1/v2 F8's quoted-rent and score halves.
- `negotiate_lease` and `request_rent_renegotiation` now recompute installments and parcel rent immediately (`community.ts:576-590`; `land-auctions.ts:545-559`), closing v1/v2 F9.

## Broken / missing now

- **NEW-5 / F3 residual:** the seeded `home_place_40` agreement is created without a `parcelId` (P1; `src/farmbench/engine/scenario.ts:296-300`), while the parcel object does carry `parcelId:'home_place_40'` (`:302-310`). `renewLeasesOnNoticeDay` skips agreements with no `parcelId` when there is no timely notice (`:1033-1037`), so the seeded lease never auto-renews and emits no `LEASE_RENEWAL` notice at day 185. Giving notice on it does terminate it (P8), so the exit path works; only silent roll-forward behaviour differs. For a one-year tenant this is benign, but it is an inconsistency with newly created leases.
- **F8 residual:** `missedNoticeRecurrenceDay(365)` still returns 550 — outside the 1–365 crop year — and remains a dead public wrapper with no engine caller (`src/farmbench/engine/leases.ts:51-57`).
- `expireRentRenegotiations` only acts on `status === 'pending'`, but both renegotiation tools store `accepted`/`refused` synchronously (`lease-engine.ts:1111-1134`; `community.ts:541`, `:609`; `land-auctions.ts:513`), so the expiry path is inert. No user-visible harm, but dead logic.
- There is still no standalone `settle_lease_auction` tool; `settleLeaseAuction` is engine-only and reached through `bid_on_land_auction` (`land-auctions.ts:269-275`). This is acceptable but differs from the prompt's tool-name list.

## Exact fixes

- NEW-5/F3: pass `parcelId: lease.id` to `createLeaseAgreement` in `scenario.ts:296-300` so the seeded lease participates in renewal on the same terms as created leases. Add a seed-1 probe that advances to day 185 with no notice and asserts a `LEASE_RENEWAL` notice and a +365 day bump.
- F8: clamp `missedNoticeRecurrenceDay` into the next term window (`LEASE_TERM_START_DAY..LEASE_TERM_END_DAY` + 365) and wire it into `renewLeasesOnNoticeDay`'s notice-day bump, or delete it if the engine computes the next deadline directly.
- Either store renegotiation requests as `pending` until a Night decision resolves them (so `expireRentRenegotiations` is live), or remove the expiry helper; keep `negotiate_lease` and `request_rent_renegotiation` behaviour unchanged.
- Document in `lat.md/tool-catalog.md` that auction settlement is reached through `bid_on_land_auction` (no `settle_lease_auction` tool), so the prompt's tool-name list matches the shipped surface.
