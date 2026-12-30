# The cut-flower farmer (annual repeat-cut bunch enterprise)

Audit of `prompts/scenario-prompts/92-flower-farmer.md` against the current `src/farmbench` tree and `lat.md` documentation, re-derived on 2026-12-29.

## Audit context

| Field | Value |
|---|---|
| Seed | `--seed 1` (fixed, recorded; **no dispatcher probe executed**) |
| Ruleset | `realism_v1` (`src/farmbench/engine/state/advanced-systems-state.ts#RulesetId`) |
| Opening scenario | `standard` / `CANONICAL_OPENING_ID` (`src/farmbench/engine/state/opening-scenarios.ts#buildOpeningState`) |
| Opening state | 40-acre leased field `F-001` split into two 20-acre realism zones (`buildOpeningStripZonesForField`), 4-phase clock, starting cash, layer flock, starting fleet and structures |
| Active domains at open | `farm`, `livestock`, `machinery`, `storage` (`src/farmbench/engine/active-domains.ts#activeDomains`) |
| Horizon | 365 crop days / 1,460 ticks (4 phases/day) |
| Evidence classes | `source-verified` throughout; **no `runtime-probed` claim**; no `committed-artifact` claim used for current status |

## Verdict

**Not functional** — source-only verdict for the standard 365-day opening scenario (seed 1, `realism_v1`).

The flower contract is wide and real (`flower-contract.ts`, `flower-quality.ts`, `flower-enterprise.ts`, cooler asset, `florist_direct`/`flower_cull` channels, bunch lots, Night decay), and most of stages 2–7 trace cleanly end-to-end through live handlers. However, **the standard opening cannot complete the core loop at all**: the only harvestable unit is a 20-acre zone (crop yield ≈ 30,000–59,000 bunches per cut), while the single, non-expandable flower cooler holds 2,400 bunches and `hold_flowers` requires the *whole* lot to fit. Every sale path requires the lot to sit in a serviceable cooler, so the first cut mints a lot that no public tool can cool, sell, or dispose of. That is a sub-strategy-level deadlock independent of seed.

- **Technical support: Partially functional** — the flow is implemented and mostly wired (see per-stage gates), but the stage-1 → 6 → 7 path is broken at the cooler-capacity seam (FF-06) and two stage-3 gates do not bite as documented (FF-07, FF-08); several observations name the wrong next tool (FF-09, FF-10).
- **Economic result: not established.** No fixed-seed 365-day run was executed (runtime not re-probed). Source arithmetic shows the cost stack is small relative to bunch revenue if the cooler bottleneck is ignored, but that bottleneck makes any realistic plant size unreachable, so no profitability claim is made.

## Stage verdict matrix

| # | Stage | Technical | Key gate results |
|---|---|---|---|
| 1 | Orientation | **Partially functional** | Crop id, bunch unit, `florist_direct` and cooler build discoverable; bloom windows / `expected_cuts_per_year` are not published before planting (FF-10); no flower lever in `get_profit_levers` (FF-10) |
| 2 | Establishment | **Functional** | `order_input` seed/plugs, `raise_transplants` (cut_flowers is a transplant crop), `plant_field` → `createCropStand` with `flowerCutting` all live; planting is whole-zone only (minimum 20 acres), which is the trigger for FF-06 |
| 3 | Bloom and tending | **Partially functional** | `stageForStandGdd` holds flower stands at `flowering`; `floweringHeatGroup` routes both flower ids; heat loss reaches daily quality; persisted `floweringHotDays` never resets (FF-07) and is never passed to `flowerHarvestGrade` (FF-08) |
| 4 | First cut | **Functional (mechanics) / blocked (holding)** | `harvest_field` gates on `flowerStandHarvestReady`, mints `FL-<order>` bunch lot, leaves stand open at non-final cut, books per-cut labour; lot is un-holdable at opening scale (FF-06) |
| 5 | Repeat cuts | **Functional (mechanics)** | Non-final cut resets GDD/quality, increments `cutsThisYear`, new unique lot id, per-cut labour keyed per crop-year-cut; 4-cut cadence reachable in-window with correct timing |
| 6 | Bunch grading and cooling | **Partially functional** | `build_postharvest_line` (`flower_grading`) + `process_harvest_lot` mint graded lots with 7-day shelf life at 300 kg/day; cooler capacity is 2,400 bunches, single and non-expandable (FF-06); `COOLER_FULL` names `sell_product` (FF-09) |
| 7 | Florist sale | **Functionally wired, unreachable at scale** | `sell_direct` `florist_direct`/`flower_cull`, `settle_florist_demand`, `get_market_channels`, `get_market_standing`, engine-priced via `settledLotPriceCents`, standing and capacity gates, one-time consumption — all live; reaches only cooler-held lots |
| 8 | Profit and repeatability | **Partially functional** | Ledger/NAV/cut labour/enterprise budget reconcile; no flower-specific NAV bucket (FF-05); second cycle and year boundary handled in the cut-cycle normalizer; no runtime profit claim |

## Findings summary

| ID | Severity | Finding |
|---|---|---|
| FF-06 | Critical | Cooler capacity (2,400 bunches, single, non-expandable) versus minimum harvestable 20-acre zone (~30,000–59,000 bunches) deadlocks `hold_flowers` → every sale outlet refuses unheld lots |
| FF-07 | Medium | Persisted `floweringHotDays` is never reset (cool-day zero is dropped from the telemetry patch; non-final cut leaves it) |
| FF-08 | Medium | `harvestQualityOverlay` never passes `floweringHotDays` into `evaluateFlowerQuality`; the documented heat band in `flowerHarvestGrade` is dead |
| FF-09 | Medium | Flower cooler alerts and the `COOLER_FULL` refusal name `sell_product`, which redirects raw crop lots and cannot sell them |
| FF-10 | Medium | `get_crop_guide` returns the forage `per_cut` bulletin for flowers and publishes no cut windows or expected cuts; `get_profit_levers` has no flower lever |
| FF-05 | Medium | (still open) No flower-specific NAV line; flower value rides the shared inventory and growing-crop buckets |
| FF-11 | Low | `detailedNavSync` is an exported zero-caller helper and is cited as the NAV anchor |

## Report contents

- [01-orientation.md](01-orientation.md)
- [02-establishment.md](02-establishment.md)
- [03-bloom-and-tending.md](03-bloom-and-tending.md)
- [04-first-cut.md](04-first-cut.md)
- [05-repeat-cuts.md](05-repeat-cuts.md)
- [06-bunch-grading-and-cooling.md](06-bunch-grading-and-cooling.md)
- [07-florist-sale.md](07-florist-sale.md)
- [08-profit-and-repeatability.md](08-profit-and-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Method

- Source-first: every claim was re-derived from current `src/farmbench` and `lat.md`; prior audit text in this folder was replaced, not reused.
- Evidence classes: `source-verified` for all claims in this pass.
- No `bun test`, no full check chain, and no live model provider were run. No fixed-seed dispatcher probe was executed (no operator authorization), so no runtime success is claimed.
- Resolved items from the prompt (AUD-01, AUD-02 heat half, FF-03, FF-04, AUD-03, HI-04) were re-checked at their current symbols and are **not** re-reported.

