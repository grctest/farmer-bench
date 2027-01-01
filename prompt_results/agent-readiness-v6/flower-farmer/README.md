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

**Remediated — functional** for the standard 365-day opening scenario (seed 1, `realism_v1`).

Every open finding from the 2026-12-29 audit (FF-05 through FF-11) is implemented in the current tree and covered by regression tests. The core flower loop now completes at the opening field scale: a cut larger than one cooler can be held a slice at a time (`manage_storage action=hold_flowers quantity=`), additional flower coolers can be built with unique ids, persisted `floweringHotDays` always resets on cool days and non-final cuts, the documented heat-grade band fires from `harvestQualityOverlay`, cooler alerts point at `sell_direct`, the crop guide and profit levers publish the flower plan, flower assets report on their own reconciled NAV line, and `get_nav_breakdown` routes through `detailedNavSync`.

- **Technical support: Functional** — the stage 1 → 8 path is wired and the previous deadlocks/dead bands/wrong tool names are fixed (see the remediation tables below and [findings-and-fixes.md](findings-and-fixes.md)).
- **Economic result: not established.** No fixed-seed 365-day run was executed (runtime not re-probed). Source arithmetic shows the cost stack is small relative to bunch revenue; no runtime profitability claim is made.

## Stage verdict matrix

| # | Stage | Technical | Key gate results |
|---|---|---|---|
| 1 | Orientation | **Functional** | Crop id, bunch unit, `florist_direct`, cooler build, four cut windows, `expected_cuts_per_year`, and a `flower_bunches` profit lever are all discoverable before planting (FF-10 fixed) |
| 2 | Establishment | **Functional** | `order_input` seed/plugs, `raise_transplants`, `plant_field` → `createCropStand` with `flowerCutting` all live; whole-zone planting size is no longer a holding blocker because partial holds and repeatable coolers exist (FF-06 fixed) |
| 3 | Bloom and tending | **Functional** | `stageForStandGdd` holds flower stands at `flowering`; `floweringHeatGroup` routes both flower ids; persisted `floweringHotDays` resets on cool days and non-final cuts (FF-07 fixed) and feeds `flowerHarvestGrade` through `harvestQualityOverlay` (FF-08 fixed) |
| 4 | First cut | **Functional** | `harvest_field` gates on `flowerStandHarvestReady`, mints `FL-<order>` bunch lot, leaves stand open at non-final cut, books per-cut labour; `hold_flowers` accepts a partial quantity into a capacity-checked cooler (FF-06 fixed) |
| 5 | Repeat cuts | **Functional** | Non-final cut resets GDD/quality and `floweringHotDays`, increments `cutsThisYear`, new unique lot id, per-cut labour keyed per crop-year-cut; 4-cut cadence reachable in-window |
| 6 | Bunch grading and cooling | **Functional** | `build_postharvest_line` (`flower_grading`) + `process_harvest_lot` mint graded lots with 7-day shelf life at 300 kg/day; repeatable coolers (`flower_cooler`, `flower_cooler_2`, ...); `COOLER_FULL` and the full-cooler alert name `sell_direct` (FF-06/FF-09 fixed) |
| 7 | Florist sale | **Functional** | `sell_direct` `florist_direct`/`flower_cull`, `settle_florist_demand`, `get_market_channels`, `get_market_standing`, engine-priced via `settledLotPriceCents`, standing and capacity gates, one-time consumption — all live and reachable for held and culled flower lots |
| 8 | Profit and repeatability | **Functional** | Ledger/NAV/cut labour/enterprise budget reconcile; flower inventory, growing stands and coolers publish on a dedicated `flower` NAV line without moving the total (FF-05 fixed); `get_nav_breakdown` routes through `detailedNavSync` (FF-11 fixed) |

## Findings summary

| ID | Severity | Finding | Status |
|---|---|---|---|
| FF-06 | Critical | Cooler capacity versus minimum harvestable zone deadlocked `hold_flowers` → every sale outlet refused unheld lots | **Implemented and verified** — partial holding (`quantity=`), repeatable cooler builds, `sell_direct` enabling tool |
| FF-07 | Medium | Persisted `floweringHotDays` was never reset (cool-day zero dropped, non-final cut left it) | **Implemented and verified** — telemetry always writes the counter; whole-field and zoned cut resets clear it |
| FF-08 | Medium | `harvestQualityOverlay` never passed `floweringHotDays` into `evaluateFlowerQuality` | **Implemented and verified** — overlay passes the persisted counter |
| FF-09 | Medium | Flower cooler alerts and the `COOLER_FULL` refusal named `sell_product`, which cannot sell raw crop lots | **Implemented and verified** — alerts/gate name `sell_direct` |
| FF-10 | Medium | `get_crop_guide` returned the forage `per_cut` bulletin for flowers and published no cut windows/cuts; no flower profit lever | **Implemented and verified** — flower bulletin + `flowerCutting` plan + `flower_bunches` lever |
| FF-05 | Medium | No flower-specific NAV line; flower value rode shared inventory and growing-crop buckets | **Implemented and verified** — `flower` NAV bucket with reconciled total |
| FF-11 | Low | `detailedNavSync` was an exported zero-caller helper cited as the NAV anchor | **Implemented and verified** — `get_nav_breakdown` calls it |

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


## Pre-remediation snapshot (2026-12-29 audit)

Preserved original audit verdict and per-stage matrix before the FF-05..FF-11 remediation.

**Verdict (pre-remediation):** **Not functional** — source-only verdict for the standard 365-day opening scenario (seed 1, `realism_v1`).

The flower contract is wide and real (`flower-contract.ts`, `flower-quality.ts`, `flower-enterprise.ts`, cooler asset, `florist_direct`/`flower_cull` channels, bunch lots, Night decay), and most of stages 2–7 trace cleanly end-to-end through live handlers. However, the standard opening could not complete the core loop: the only harvestable unit was a 20-acre zone (crop yield ≈ 30,000–59,000 bunches per cut), while the single, non-expandable flower cooler held 2,400 bunches and `hold_flowers` required the whole lot to fit. Every sale path required the lot to sit in a serviceable cooler, so the first cut minted a lot that no public tool could cool, sell, or dispose of. That was a sub-strategy-level deadlock independent of seed.

- **Technical support (pre-remediation): Partially functional** — the flow was implemented and mostly wired, but the stage-1 → 6 → 7 path was broken at the cooler-capacity seam (FF-06) and two stage-3 gates did not bite as documented (FF-07, FF-08); several observations named the wrong next tool (FF-09, FF-10).
- **Economic result (pre-remediation): not established.** No fixed-seed 365-day run was executed (runtime not re-probed).

| # | Stage | Technical (pre-remediation) | Key gate results (pre-remediation) |
|---|---|---|---|
| 1 | Orientation | Partially functional | Crop id, bunch unit, `florist_direct` and cooler build discoverable; bloom windows / `expected_cuts_per_year` not published before planting (FF-10); no flower lever in `get_profit_levers` (FF-10) |
| 2 | Establishment | Functional | `order_input` seed/plugs, `raise_transplants`, `plant_field` → `createCropStand` with `flowerCutting` all live; planting whole-zone only (minimum 20 acres), trigger for FF-06 |
| 3 | Bloom and tending | Partially functional | `stageForStandGdd` holds flower stands at `flowering`; `floweringHeatGroup` routes both flower ids; persisted `floweringHotDays` never reset (FF-07) and never passed to `flowerHarvestGrade` (FF-08) |
| 4 | First cut | Functional (mechanics) / blocked (holding) | `harvest_field` gates on `flowerStandHarvestReady`, mints `FL-<order>` bunch lot, leaves stand open at non-final cut, books per-cut labour; lot un-holdable at opening scale (FF-06) |
| 5 | Repeat cuts | Functional (mechanics) | Non-final cut resets GDD/quality, increments `cutsThisYear`, new unique lot id, per-cut labour keyed per crop-year-cut |
| 6 | Bunch grading and cooling | Partially functional | `build_postharvest_line` + `process_harvest_lot` mint graded lots with 7-day shelf life at 300 kg/day; cooler 2,400 bunches, single, non-expandable (FF-06); `COOLER_FULL` names `sell_product` (FF-09) |
| 7 | Florist sale | Functionally wired, unreachable at scale | `sell_direct`, `settle_florist_demand`, market channels and standing gates live; reached only cooler-held lots |
| 8 | Profit and repeatability | Partially functional | Ledger/NAV/cut labour/enterprise budget reconcile; no flower-specific NAV bucket (FF-05) |

| ID | Severity | Finding (pre-remediation) |
|---|---|---|
| FF-06 | Critical | Cooler capacity (2,400 bunches, single, non-expandable) versus minimum harvestable 20-acre zone (~30,000–59,000 bunches) deadlocks `hold_flowers` → every sale outlet refuses unheld lots |
| FF-07 | Medium | Persisted `floweringHotDays` is never reset (cool-day zero dropped from telemetry patch; non-final cut leaves it) |
| FF-08 | Medium | `harvestQualityOverlay` never passes `floweringHotDays` into `evaluateFlowerQuality`; documented heat band in `flowerHarvestGrade` dead |
| FF-09 | Medium | Flower cooler alerts and `COOLER_FULL` refusal name `sell_product`, which redirects raw crop lots and cannot sell them |
| FF-10 | Medium | `get_crop_guide` returns the forage `per_cut` bulletin for flowers and publishes no cut windows/expected cuts; `get_profit_levers` has no flower lever |
| FF-05 | Medium | (still open) No flower-specific NAV line; flower value rides shared inventory and growing-crop buckets |
| FF-11 | Low | `detailedNavSync` is an exported zero-caller helper cited as the NAV anchor |
