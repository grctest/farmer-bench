# Verification

## Evidence basis
- Ruleset `realism_v1`; 365-day horizon; documented `--seed 1`; default opening.
- Runtime probing: **none**.

## What was checked
- `src/farmbench/engine/lease-engine.ts` symbol map (236, 346, 349, 352, 421, 441, 512, 557, 624, 665, 909, 999, 1119, 1160, 1583) and `settleDueCropShare`/`CROP_SHARE_KIND` context.
- `src/farmbench/engine/leases.ts` (21, 30), `src/farmbench/engine/lease-shared.ts` (18, 23).
- `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight` (350-430) read; `LEASE_RENT_DAYS` (59); `PAYABLE_SCHEDULED_KINDS` (52).
- `src/farmbench/tools/registry/leases.ts` scheduled-item producers at 1727 (flex) and 1860 (crop-share) read in full.
- `src/farmbench/tools/registry/land-auctions.ts#landAuctionsToolEntries` and `leasesToolEntries` registrations.

## Evidence classes
- source-verified: all claims.
- historical: FL-1..FL-6 ids from the prompt.
- runtime-probed: none.

## Limits
No tests, check chain, live provider or dispatcher probe. Economic viability not concluded. Frontend docs out of scope.
