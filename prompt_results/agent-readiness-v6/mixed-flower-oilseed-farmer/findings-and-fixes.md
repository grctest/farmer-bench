# Findings and fixes — The mixed flower + oilseed sunflower farmer (renewed analysis, 2026-11-30 current-source trace)

Audit control: seed **1** (recorded, **not executed**); ruleset `standard`; opening scenario `standard`; horizon 365 days / 1460 ticks. No runtime provider, dispatcher probe, or `bun test` run. All claims **source-verified** against current `src/farmbench`; catalog/reference artifacts are labelled **committed-artifact**. No fix was applied.

## Resolved since the prior audit

- **MX-04 — RESOLVED.** Named flower variety rows in `catalog/data/varieties/varieties.json` served by `engine/varieties.ts#varietiesForCrop`/`rankVarieties` (**committed-artifact**).
- **MX-05 — RESOLVED.** `applyFlowerHarvestCompletion` mints `FL-${order.id}`, disjoint from the oilseed `L-${order.id}` prefix (`crop-completion-harvest.ts`).
- **MX-06 — RESOLVED.** `flower_cull` buys bunches; `oil_crush` buys oilseed `sunflower` in pounds.
- **AUD-03 — RESOLVED.** `buyerStandingBlock` before pricing.

## Still open

### AUD-02 — Medium — flowering heat rule has no flower branch

**source-verified.** `floweringHeatGroup` (`engine/crop-zones.ts:1391-1414`) branches only on corn/soybean/sorghum/sunflower/pumpkin/canola/small-grain and returns `undefined` for either flower id; `FLOWERING_HEAT_RULES` has no flower key. Hot bloom reaches grade only through generic sensitivity weights.

**Fix (exact symbol):** add flower branches in `src/farmbench/engine/crop-zones.ts#floweringHeatGroup` and flower keys in `FLOWERING_HEAT_RULES`, then feed `src/farmbench/engine/flower-quality.ts#flowerHarvestGrade`.

**Positive regression:** a hot flowering window on `cut_flowers` lowers graded price versus a cool control at seed 1; **Negative regression:** grade and price are unchanged, proving the gate is dead.

### MX-07 — Low — no dedicated flower NAV line

**source-verified.** `engine/state/nav.ts`, `engine/scoring.ts#scoreFarmRun` and `engine/scoring-nav-helpers.ts#lotNavLines` have no flower/bunch bucket; flower lots are valued through generic `inventory`. Per-enterprise margin is only an observation view (`engine/flower-enterprise.ts#flowerEnterpriseBudget`).

**Fix (exact symbol):** add a flower NAV line in `src/farmbench/engine/scoring.ts#lotNavLines`/NAV assembly keyed on `flower-contract.ts#isFlowerLot`.

**Positive regression:** a mixed run reports non-zero flower and oilseed NAV lines that sum to total inventory; **Negative regression:** only one generic inventory line is reported.

## Premise / evidence note

AUD-01 (Low, premise drift, not a source defect): `FLOWER_CROP_IDS`, `flower-contract.ts`, the flower cooler asset and `CHANGELOG.md` confirm the enterprise is implemented; the fix is to regenerate the prompt premise (out of scope here), not source. Positive: a source scan resolves every cited flower symbol; negative: a pre-flower commit resolves none.
