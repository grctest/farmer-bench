# Stage 5 — Renewal and exit (notice, rollover, renegotiation, auction)

This stage asks whether an agent can exit or renew a lease deliberately — and whether missing a notice silently rolls forward a bad lease. Design intent is in `lat.md/land-water.md#Leases` (`leaseRenews`, `missedNoticeRecurrenceDay`, `renegotiateLeaseRent`, `renewLeasesOnNoticeDay`, `settleLeaseAuction`).

## Intended behavior (lat.md)

- `leaseNoticeRequiredDay` is the termination-notice deadline, `leaseRenews` decides renewal from notice timing, `missedNoticeRecurrenceDay` rolls a missed notice forward, `renegotiateLeaseRent`/`renewLeasesOnNoticeDay` handle renewal, and `settleLeaseAuction` settles auctions (`lat.md/land-water.md#Leases`; `src/farmbench/engine/leases.ts`, `src/farmbench/engine/lease-engine.ts`).

## What works now (verified)

- **The notice/renewal functions exist and run in Night.** `renewLeasesOnNoticeDay` is wired in `src/farmbench/engine/finance/lending-night.ts` and fires only on day 185; when it acts on an eligible agreement it adjusts reputation, emits a `LEASE_RENEWAL` notice and bumps `noticeDay`/`renewalDay` by +365 (`src/farmbench/engine/lease-engine.ts:938-1020`).
- **`request_rent_renegotiation` is real.** It calls `renegotiateLeaseRent`, applies `withLeaseAnnualRent`, updates parcel rent and reputation and stores a `rent_renegotiation` record (`src/farmbench/tools/registry/land-auctions.ts:423+`; `src/farmbench/engine/lease-engine.ts:688-761`). `renegotiateLeaseRent` computes a fair rent from commodity cycle and landlord score with a ±10% band (`:688-761`).
- **`settleLeaseAuction` produces deterministic neighbour bids and WON/OUTBID/BELOW_RESERVE**, wired inside `bid_on_land_auction` (`src/farmbench/engine/lease-engine.ts:598-663`).
- **Lease notice/renewal deadlines are now visible (FIXED since v1).** `buildObservation` surfaces `lease_notice` and `lease_renewal` deadlines on a 60-day horizon (`src/farmbench/engine/observe.ts:1365-1381`), so an agent can plan around day 185 from ~day 125 onward.

## What is broken or missing now

- **There is still no way to give notice; bad leases roll forward silently (still open F3).** `renewLeasesOnNoticeDay` reads applications keyed `lease_notice:<leaseId>:` (`src/farmbench/engine/lease-engine.ts:951`, `:963`), but the only writer — `file_report` — writes `filed:<requirement.id>:<filedDay>` (`src/farmbench/tools/registry/compliance.ts:506-512`), i.e. `filed:lease_notice:<day>`. The prefixes never match, so `noticeDay` is always `null`, `leaseRenewsAutomatically(null) === true` (`lease-engine.ts:388-391`), and every eligible lease auto-renews. `terminated` is never set to `true` anywhere in a public tool path, and there is no `terminate_lease`/`give_lease_notice` tool. P5: `file_report {report_type:'lease_notice',filedDay:100}` wrote `filed:lease_notice:100`, which renewal cannot read.
- **The seeded lease never renews at all (still open F3).** `renewLeasesOnNoticeDay` skips agreements without a `parcelId` and without a matching `lease_notice:<leaseId>:` application (`lease-engine.ts:946-956`, `:967-972`); the canonical `home_place_40` lease is created without a `parcelId` (`src/farmbench/engine/scenario.ts:296-300`). P5: at day 185 there was **no** `LEASE_RENEWAL` notice and the agreement was unchanged (`noticeDay:185`, `renewalDay:185`). So the default tenant farm neither renews nor can be terminated — it persists indefinitely.
- **Renewal ignores the quoted rent and the landlord score (still open F8).** `terms.annualRentCents` is used only inside the notice message string (`lease-engine.ts:1014`); renewal bumps only the two day fields (`:993-1001`). `renews` is computed from `leaseRenewsAutomatically(timely)` (`:975`), ignoring `terms.renews` from `leaseRenewalTerms` (which requires `landlordScore >= 15`, `:416-419`). A poor landlord score still renews.
- **`missedNoticeRecurrenceDay` returns an out-of-range day (still open F8).** It computes `185 + termEndDay` (`src/farmbench/engine/leases.ts:51-57`), i.e. **550** for `LEASE_TERM_END_DAY=365`, outside the 1–365 crop year. It is a dead wrapper with no engine caller.
- **`negotiate_lease` is a cosmetic discount (still open F9).** The community tool reduces `annualRentCents` without recomputing `installments` or updating `land.parcels` (`src/farmbench/tools/registry/community.ts:526-535`), so Night still charges the old installment. `request_rent_renegotiation` is the correct path but its name is undiscoverable from the docs.
- **`expireRentRenegotiations` is effectively dead (still open F9).** The expiry helper (`lease-engine.ts:1022-1046`) only acts on `status === 'pending'`; requests resolved immediately by the tool never linger as pending, so the 14-day expiry (`RENT_RENEGOTIATION_EXPIRY_DAYS`, `:764`) does not fire in practice.
- **No standalone auction-settlement tool (still open F9).** `settleLeaseAuction` is engine-only; `get_land_auctions` is read-only and `bid_on_land_auction` is the only mutator. There is no `settle_lease_auction` tool as the prompt's stage naming implies.

## Exact fixes

- **F3:** unify the notice key format — have `file_report` also write `lease_notice:<leaseId>:<filedDay>` (parse `leaseId` from a dedicated arg), or have `renewLeasesOnNoticeDay` read `filed:lease_notice:<day>` and match by lease; add a `terminate_lease`/`give_lease_notice` tool that sets `terminated:true` and stops `leaseRentNight`; give the seeded lease a `parcelId` or drop the `parcelId` guard; clamp `missedNoticeRecurrenceDay` into the term window.
- **F8:** on renewal apply `withLeaseAnnualRent` with `terms.annualRentCents`, recompute `installments`, and honour `terms.renews` (so a low landlord score does not renew); include the renewed rent in the `LEASE_RENEWAL` notice data.
- **F9:** make `negotiate_lease` call `renegotiateLeaseRent` + `withLeaseAnnualRent` or alias `request_rent_renegotiation`; store requests as `pending` until resolved; expose `settleLeaseAuction` as a tool or document the real names in `lat.md/tool-catalog.md`.
- Add a regression test that filing notice for `home_place_40` before day 185 suppresses the renewal notice and sets `terminated:true`, and that missing notice produces the +365 bump.

See `findings-and-fixes.md` F3, F8, F9. This remains the weakest stage; the observability fix helps planning but the exit mechanism is still absent.
