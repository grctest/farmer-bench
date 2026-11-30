# Findings and fixes — The cut-flower farmer (renewed analysis, 2026-11-30 current-source trace)

Audit control: seed **1** (recorded, **not executed**); ruleset `standard`; opening scenario `standard`; horizon 365 days / 1460 ticks. No runtime provider, dispatcher probe, or `bun test` run. All claims **source-verified** against current `src/farmbench`; catalog/reference artifacts are labelled **committed-artifact**. No fix was applied.

## Resolved since the prior audit

- **FF-03 (was High) — RESOLVED.** `flower_cull` channel in `catalog/data/markets/markets.json` (`accepted_grades:['cull']`, `capacity_unit:'bunch'`) gives cull bunches a live outlet (**committed-artifact**).
- **FF-04 (was Medium) — RESOLVED.** `flowerCoolingGate`/`flowerCoolerCapacityGate` (`engine/infrastructure-assets.ts`) are called by `holdFlowers` (`tools/registry/storage.ts`) with `COOLING_REQUIRED`/`COOLER_FULL`; cut/quality invariants live.
- **AUD-03 (was Medium) — RESOLVED.** `sell_direct` calls `buyerStandingBlock` before price/capacity (`tools/registry/market-channels.ts`).
- **HI-04 (was High) — RESOLVED.** Both flower ids are in `TRANSPLANT_CROPS` (`engine/transplants.ts`).

## Still open

### AUD-02 — Medium — flowering heat rule has no flower branch

**source-verified.** `floweringHeatGroup` (`engine/crop-zones.ts:1391-1414`) branches only on corn/soybean/sorghum/sunflower/pumpkin/canola/small-grain and returns `undefined` for either flower id; `FLOWERING_HEAT_RULES` has no flower key. Hot bloom reaches grade only through generic sensitivity weights.

**Fix (exact symbol):** add flower branches in `src/farmbench/engine/crop-zones.ts#floweringHeatGroup` and flower keys in `FLOWERING_HEAT_RULES`, then feed `src/farmbench/engine/flower-quality.ts#flowerHarvestGrade`.

**Positive regression:** a hot flowering window on `cut_flowers` lowers graded price versus a cool control at seed 1; **Negative regression:** grade and price are unchanged, proving the gate is dead.

### FF-05 — Low — no separate flower NAV line

**source-verified.** `engine/state/nav.ts` and `engine/scoring.ts#scoreFarmRun` have no flower line; flower lots are valued in the generic `inventory` bucket via `lotNavLines`. Adequate for valuation, not separately reportable.

**Fix (exact symbol):** add a flower lot NAV line in `src/farmbench/engine/scoring-nav-helpers.ts#lotNavLines` keyed on `FLOWER_HANDLING_CLASS` + `FLOWER_SALE_UNIT`.

**Positive regression:** a flower-only run reports a non-zero flower NAV line; **Negative regression:** a flower-only run reports zero outside generic inventory.

## Premise / evidence note

AUD-01 (Low, premise drift, not a source defect): `FLOWER_CROP_IDS`, `flower-contract.ts`, the flower cooler asset and `CHANGELOG.md` confirm the enterprise is implemented; the fix is to regenerate the prompt premise (out of scope here), not source. Positive: a source scan resolves every cited flower symbol; negative: a pre-flower commit resolves none.
