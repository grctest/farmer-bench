# Stage 5 — Lean grading (no post-harvest line; downgraded grade; positive-quantity saleable lot)

**Verdict: Fully functional.** Evidence class: **source-verified**. Seed/ruleset/opening scenario/active domains: N/A (no run). Horizon: 365 days / 4 phases / 1,460 ticks. Runtime behavior **not re-probed**.

## Public tools and exact surface

| Tool / action | Phase | Domain | Registration | Notes | Evidence |
|---|---|---|---|---|---|
| `process_harvest_lot` | M/A/E | `field_work` | `src/farmbench/tools/registry/crop-animal-expansion.ts:106` | requires an installed line (`lineId`); value-add step, *not* required to sell flowers | source-verified |
| `build_postharvest_line` (`buildPostharvestLine`) | M/A/E | `field_work` | `crop-animal-expansion.ts` / `engine/postharvest.ts#buildPostharvestLine:367` | capital; deliberately skipped by persona | source-verified |
| `sell_direct`, `sell_product` | M/A/E | `markets` | `market-channels.ts:466`, `markets.ts:912` | sell the harvest-grade raw bunch directly | source-verified |

## Evidence matrix

| Gate | Source evidence | Result |
|---|---|---|
| **Exposed** | one `process_harvest_lot` entry; `buildPostharvestLine` engine helper with `ALREADY_INSTALLED` guard (`postharvest.ts:376`) | Pass |
| **Reachable** | `processHarvestLot` requires a real line (`UNKNOWN_ID` when missing, `:506-511`) — by design; the *no-line* path is to sell the harvest-grade raw lot, which is reachable | Pass |
| **Executed** | `processHarvestLot` mints collision-checked `*-GRADED` id, stamps 7-day dated life, posts labour/energy ledger (`:630-676`) | Pass |
| **Effective** | grade for a flower lot keeps persisted florist grade rather than a caller/generic line grade (`:649-654`); skipped inputs already lowered that grade at harvest | Pass |
| **Observable/recoverable** | `ALREADY_GRADED` refusal stops a second pass resetting shelf life/premium (`:519-535`); `dispose_expired_finished_good` for expired lots | Pass |
| **Settled/durable** | graded-lot sale gated by `gradedLotSaleGate` (`value-added-processing.ts:481-512`); invariants bound dated stamps (`invariants-extra.ts#assertHistoryAndGradedLots:2318`) | Pass |
| **Repeatable** | unique graded ids via suffix loop (`:632-638`); one expiry write-down (`postharvest.ts#advancePostharvestNight:746`) | Pass |

## Complete trace

- **No-line path:** `harvestToInventory` already stamps the immutable flower-quality snapshot and florist grade at harvest (`crop-completion.ts:1591-1612`; `crop-zones.ts:1339-1349`). `sell_direct` resolves the persisted grade via `directSaleEffectiveGrade` and `channelAcceptsGrade` (`market-channels.ts:667-681`) and prices through `settledLotPriceCents` (`:1204-1222`). The agent can sell a positive-quantity graded bunch lot with **no** `buildPostharvestLine` and no processing line — source-verified.
- **`process_harvest_lot` when used:** `POSTHARVEST_LINES` includes a `flower_grading` kind; `processHarvestLot` refuses a non-ornamental lot for that kind (`:549-552`), converts consumed kg back to whole bunches (`:570-616`), keeps the source flower grade and snapshot (`:643-660`), stamps `gradedShelfLifeDays = POSTHARVEST_GRADED_SHELF_LIFE_DAYS = 7` (`postharvest.ts:199`, `:658`), and posts labour/energy cash (`:676+`).
- **Grade downgrade for skipped inputs:** the grade used here is the harvest grade, which already reflects `cumulativeQuality` degraded by withheld spray/fertilizer (stage 3), plus Night vase-life decay. No caller `grade` label can upgrade it (`grade` is in `IGNORED_SALE_PRICE_ARGS`/ignored set, `market-channels.ts:924-932`; `persistedFlowerSaleGrade` floors unknown grades to `cull`, `flower-quality.ts:235-250`).
- **Night caller / spoilage:** `advancePostharvestNight` (`postharvest.ts:739-794`) writes down expired graded lots once (`gradedSpoiled` guard) with a balanced `losses`/`inventory` entry; `consumeInventoryQuantity` (`storage-logistics.ts:873`) is the single quantity consumer for value-added batches.
- **Observability:** `get_storage_status` and `get_value_added_status` publish lots/batches; `lat.md/crop-operations.md:108-113` documents the line lifecycle.
- **Ledger/NAV:** graded lots carry value from source plus labour/energy and a 7-day life; sale cash posts once via `sellSpotLot`; NAV inventory at book value.

No open finding at this stage. (MI-10/MI-11 concern the cooler prerequisite that blocks reaching the sale, not the grading mechanic itself.)
