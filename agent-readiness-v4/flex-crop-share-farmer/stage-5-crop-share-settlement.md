# Stage 5 — Crop-share settlement (v4)

**Fixed since v3 (F3 + F4).** `settle_crop_share` now (a) accepts `triggerCents`/`bonusSharePct` through a native schema (`src/farmbench/tools/registry/leases.ts:668-701`) and passes them to `leaseStructureSettlement` (`:732-756`), and (b) derives `structure` from the resolved agreement, rejecting non-`crop_share`/`flex` leases (`:704-727`). A share scheduled against a fixed lease can no longer double-charge its base rent. The Night pass posts the `crop_sales` split and landlord share through `settleDueCropShare` (`src/farmbench/engine/lease-engine.ts:905+`).

**Still-open.** F14: `lat.md/land-water#Leases` still names `settleLeaseAuction` where the public tool is `bid_on_land_auction`; dead wrappers (`cropShareSettlementCents` etc.) remain. Source-verified, runtime not re-probed for the full Night posting.

**Fix.** Correct the doc name; wire or delete dead wrappers; see `findings-and-fixes.md#F14`.
