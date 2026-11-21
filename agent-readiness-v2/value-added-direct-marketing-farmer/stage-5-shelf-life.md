# Stage 5 — Shelf life

Intent: finished goods decay after a dated shelf life; the 365-day horizon should let an agent sell before spoilage, and decay should be visible ([crop-operations](../../lat.md/crop-operations.md) — Value-added processing; [finance](../../lat.md/finance.md) — Lifecycles and reports).

## What works now (verified, seed 1)

`advanceProcessingNight` (`src/farmbench/engine/value-added-processing.ts:393-431`) is correct in isolation and — after v1 F-03 — now runs on owner-only farms:

- Expiry test: `now = yearIndex*365 + day >= producedYearIndex*365 + producedDay + shelfLifeDays` (`:399-405`).
- One-time 60% value haircut via `SHELF_LIFE_SPOILAGE_SHARE = 0.6` (`:129`, `:414-417`).
- Batch marked `spoiled: true` so the haircut applies once (`:424-429`).
- **Night wiring fixed.** `runNightDomainPasses` in `src/farmbench/engine/labor-system.ts:535-555` now calls `advanceProcessingNight(next, clock)` at `:545`, and the helper is invoked on **both** the hired-labour path (`:927`) and the `state.labour === undefined` early-return path (`:585-600`, call at `:595`). Seed 1 opens with no hired labour, so this is the dominant path.
- **Sale-side gate verified.** Both finished-good sale paths check the batch `spoiled` flag and reject with `EXPIRED_PRODUCT` (`src/farmbench/tools/registry/markets.ts:118-121`; `src/farmbench/tools/registry/market-channels.ts:321-336`).
- Spoilage is observable: `value_added:spoilage` alert when any batch spoils (`src/farmbench/engine/observe.ts:1408-1421`) and `spoiledBatches` in the `valueAdded` observation view (`:1424-1435`).

Probe (staged day-1 cheese batch, shelfLifeDays 1, finished lot 85,000c, then 3 `end_day`s on the owner-only seed-1 farm): batch `spoiled:false → spoiled:true`, finished lot `85,000c → 34,000c` (60% haircut), and `sell_product {product:'processed_cheese', quantity:10}` returned `EXPIRED_PRODUCT`. The regression suite `tests/unit/engine/wave-a-night-passes.test.ts` also proves three owner-only night domains advance.

Profile shelf lives (`PROCESSING_LINES`, `value-added-processing.ts:25-86`): cheese 60 d, butter 45 d, canning 365 d, freezing 180 d, curing 90 d — each leaves a plausible sale window within one crop year if the line is run early.

## What is broken or missing now

- **Shelf life can still outlast a practical sales window for late runs.** A batch produced near day 365 with 45–90-day shelf life never reaches expiry within the scored year, so its value is not haircut at scoring. This is a horizon/calibration artifact shared with finding N-3, not a wiring defect.
- **No storage-condition lever for finished goods.** The profile shelf life is fixed; there is no tool to slow decay via cold storage, and `get_value_added_status` reports `salePriceCentsPerKg`/`expectedRevenueCents` but not days-to-expiry or a suggested sell-by day (`src/farmbench/tools/registry/value-added-processing.ts:72-95`). The agent must compute `producedDay + shelfLifeDays` itself from raw batch fields.
- **Observation of spoilage is fine-grained enough** (`spoiledBatches`) but `valueAddedObservation` (`observe.ts:1424-1435`) omits the finished lots' ids and days-to-expiry, so an agent relying only on `observe` must still call `get_value_added_status` to time sales.

## Exact fixes

1. Add `daysToExpiry` and `sellByDay` to each finished lot in `get_value_added_status` (`value-added-processing.ts:80-92`) and to `valueAddedObservation` (`observe.ts:1424-1435`), derived from `producedYearIndex`/`producedDay`/`shelfLifeDays`.
2. If desired, add an optional cold-storage modifier to `advanceProcessingNight` (`:399-405`) gated on a real storage structure, with an invariant in `src/farmbench/engine/state/invariants-extra.ts#assertValueAddedState`.
3. Document in the `process_value_added_batch` description that shelf life is fixed per line and that the one-year horizon can leave late batches unspoiled at scoring.

See [findings-and-fixes.md](findings-and-fixes.md) F-03, N-3.
