# Stage 5 — Shelf life and spoilage

Intent: an expired bouquet/wreath must be blocked before cash posts, and unsold finished stock must shrink (`lat.md/compliance-trade#Compliance and trade integrity#Food safety`, `lat.md/flowers#Quality, storage, and postharvest`).

**Probe:** `bun src/farmbench/cli.ts run --seed 1`, five attempts, seed 1. **Observed ledger delta:** none observable (injected `EIO` before dispatch). Source-verified below; no runtime ledger probe was completed.

**Source symbols inspected:** `SHELF_LIFE_SPOILAGE_SHARE` (`engine/value-added-processing.ts:283`), `advanceProcessingNight` (`:824-896`), `gradedLotSaleGate`/`GradedLotSaleBlock` (`:323-358`), `finishedGoodSaleGate` (`:417-451`), `lotConsumptionBlock` (`engine/food-safety.ts`, via `compliance-trade` doc), nightly caller `engine/labor-system.ts:691`.

- `advanceProcessingNight` marks batches spoiled when `now >= producedDay + shelfLifeDays` (`:830-837`) and posts a cash-neutral `losses`/`inventory` write-down of 60% of value (`:842-869`), stamping `spoiled: true` once (`:888-892`). It is invoked nightly from `labor-system.ts:691`.
- Sale-time blocks read the persisted flag, not a direct date comparison: `sell_product` returns `EXPIRED_PRODUCT` when `batch.spoiled` (`markets.ts:144-148`); `sell_direct` does the same (`market-channels.ts:660-674`). `finishedGoodSaleGate` additionally blocks `TRACEABILITY_INCOMPLETE` and `WITHDRAWAL_ACTIVE` (`:422-450`), called from `markets.ts:171`, `market-channels.ts:675`, `market-system.ts:1180`, `markets-specialty.ts:995`.
- `gradedLotSaleGate` (`:332-358`) returns `EXPIRED_PRODUCT`/`WITHDRAWAL_ACTIVE` for `-GRADED` lots, but its only production caller is `market-channels.ts:638` (`sell_direct`). Finished bouquet lots are `processed_bouquet`, not `-GRADED`, so their expiry relies on the nightly `spoiled` flag rather than this gate. A sale executed before the nightly pass can settle a lot whose shelf-life date has already passed — a date-vs-flag seam (F-03, Medium).
- `SHELF_LIFE_SPOILAGE_SHARE` has four production readers (`value-added-processing.ts:847,878`; `postharvest.ts:600,631`), so shrink is real, not advisory.

**Verdict:** `works` for nightly shrink and flag-based rejection; `advisory-only` for direct sale-time date enforcement on finished lots.

**Findings:** F-03 (sale-time date check absent), F-04 (gradedLotSaleGate only on one outlet).
