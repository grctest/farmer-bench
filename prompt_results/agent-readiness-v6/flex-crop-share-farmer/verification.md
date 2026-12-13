# Verification - method and limits

- Read every non-test Markdown file directly under `lat.md/` (58 files) plus root `README.md` and `CHANGELOG.md`; did not read `lat.md/tests/**`, `lat.md/.cache/**`, `plans/` or `deferred/`.
- Traced the lease surface from `leasesToolEntries` and `landAuctionsToolEntries` through generated schemas, `create_lease`, `settle_negotiated_lease`, `lease_pasture`, `settle_crop_share`, `get_lease_status`, `give_lease_notice`, `terminate_lease`, `request_rent_renegotiation`, `decide_rent_renegotiation` and `bid_on_land_auction`.
- Followed the engine functions `createLeaseAgreement`, `payableLeaseInstallmentCents`, `leaseRentDueToday`, `leaseStructureSettlement`, `flexLeaseRentCents`, `cropShareSettlement`, `settleDueCropShare`, `renewLeasesOnNoticeDay`, `renegotiateLeaseRent`, `decideRentRenegotiationForState`, `expireRentRenegotiationsForState`, `settleLeaseAuction`, `leaseImprovementCompensationCents`, plus `lease-shared.ts` helpers and `parcel-transfers.ts` pricing.
- Followed Night wiring `leaseRentNight` (`obligations-night.ts:353`, called at `finance-system.ts:180`) and `settleDueCropShare`/`renewLeasesOnNoticeDay` (`lending-night.ts:133-134`), the reservation authority `market-sale-paths.ts#cropShareReservedQuantity`, the payable wall `upcomingObligationItems`, and `acreageReportKey`.
- Re-derived FL-1 by reading the exact-day gate and the status `unpaid` predicate; re-derived the prior F1 notice check at the current lines.
- No `bun test`, no full check chain, no `lat check`, no app run, no dispatcher probe, no live provider. Runtime behaviour is **not re-probed**.
- No fixed seed was set because no run was executed; ruleset `realism_v1`, canonical `standard` opening and 365-day horizon are recorded for a future probe.
- No EIO or mount error was encountered.
- Evidence classes: source-verified only; prior audit ids are historical leads re-checked in source.
