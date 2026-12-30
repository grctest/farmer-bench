# Harvest export and profit

## Scope

Does a fixed-seed 365-day year make nutrient physiology consequential?

## Design intent

`lat.md/crops.md#Yield and harvest` says mature stands settle to graded lots and harvest nutrient export is capped by the available soil pool so a higher realised yield cannot overdraw it. `lat.md/crops.md#Nutrients and fertilizer` says `crop-operations#Nutrient uptake and settlement` prices the harvest export. `lat.md/enterprise-economics.md#Chains and sale paths` says sale proceeds are engine-quoted. `lat.md/tool-catalog.md#Observation and memory` places `get_nutrient_status` / observation reads in the grounding surface.

## What works

- **Harvest export is wired on both the whole-field and zone paths.** `settleCropNutrientsAtHarvest` derives removal from realised yield and unit (`cropNutrientRemovalKgHa`), caps the *extra* export at the remaining pool, and returns unused uptake to OM/P/K (`src/farmbench/engine/crop-nutrients.ts:328-400`); call sites: `crop-completion.ts:1577`, `crop-completion-harvest.ts:908`, `crop-zone-commit.ts:857`.
- **Corn export magnitudes are real.** 200 bu/ac removal = N 201.75 kg/ha, P 39.13 kg/ha, K 55.83 kg/ha. Runtime probe P3 header.
- **Settlement yield is `yieldPotential × cumulativeQuality`** (`biologicalYield`), where `cumulativeQuality` is the season index of the six quality channels (nutrient included at 0.20 weight for corn) — so nutrient sufficiency is consequential at settlement.
- **The mathematics were measurable in the seed-1 engine probe** (corn 200 bu/ac potential, other channels neutral): N 10 → 150.4 bu/ac, N 95 → 175.6, N 250 → 192.2. Over 40 acres at $4.60/bu that is ±16.6 bu/ac ≈ $3,054 between the 95 and 250 scenarios.
- **Then the economics are marginal at the top end:** the 95 → 250 step (+155 kg N/ha) costs ≈ 5,533 lb × 55¢ = $3,043 at full split efficiency, and more at the default single-pass 0.67 factor (≈ $4,540), before the $12,600 used spreader and the unlay cost. The 10 → 95 step is the profitable one: +25.2 bu/ac over 40 ac = $4,637 revenue for ≈ $1,668 of N (full split).
- **Fuel, extra work-order cost and the idle-fleet lay-up cost** are booked by the normal machinery ledger (not re-probed end-to-end here).

## What is broken or missing for an AI agent

1. **The default farm can never see the harvest-export pool change.** Because fertiliser lands in `zoneSoils` (stage 2) and harvest export is applied to `zoneSoils` too, every pool read (`get_nutrient_status`, `get_field_status`, `get_observation`) after harvest is still field-level and unchanged. The agent cannot observe the export it is supposed to manage (F02).
2. **A full-season dispatcher run is too slow to iterate on.** `end_phase {wake_in_days: 30}` takes ~3 minutes per 30 days on this container (`p3` probe: 184 s for 30 days, 617 s for 107 days) — a 365-day loop costs >20 minutes. The agent is expected to play a 365-day season; a background day advance that does not re-seat the full tick pipeline for skipped days would be needed (all skipped days still need soil/crop settlement per the docs). This is an operational cost observation, not a scoring bug.
3. **Nutrient profitability is thin on a single year with a spreader purchase.** With the default single pre-plant pass (0.67 retention), the marginal N return (≈ $3,054 for 95→250 at $4.60/bu) is below the N cost (≈ $4,540) so the profit-maximising agent should split-apply in two stages and avoid the top-end rate; the default farm's $12,600 used spreader purchase makes one busy-year N program a net loss. The agent must be told to split-apply (`growth_stage_at_application` pre_plant + side_dress) to capture full retention — no tool result surfaces this.
4. **Export is not shown in the harvest response.** The harvest completion does not publish `exportedKgHa` / `returnedKgHa`; the agent must diff `get_nutrient_status` before/after (and that read is field-level, so on zoned fields it shows nothing).
5. **No `harvestSummary`-style nutrient ledger exists** (harvest-summary docs flag a follow-up), so year-over-year nutrient balance is not readable from a single call.

## Exact fixes

- `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` and `src/farmbench/engine/crop-zone-commit.ts` (harvest): include `nutrientExportKgHa: {nitrogenKgHa, phosphorusKgHa, potassiumKgHa}` and `nutrientReturnedKgHa` in the harvest completion / `get_observation` explain block so the agent sees the export.
- `src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder`: when the crop is a heavy N user and the agent books a single pass, echo the expected split-N loss and suggest a `growth_stage_at_application` split (two distinct stages) with the effective kg/ha.
- Fold the `nutrientExportKgHa` totals into `HarvestSummaryRecord` (`src/farmbench/engine/state/types.ts#HarvestSummaryRecord`, `harvest-summary.ts#upsertHarvestSummary`) so the year recap shows the nutrient balance (bounded retentions already exist).
- No change to the sale path is needed for this lens.

## Evidence

- Engine probe P3 (yield response and export magnitudes); source-verified `settleCropNutrientsAtHarvest` and its call sites.
- a dispatcher probe confirmed the fertilise commit and its cost/zone split (P2e) and that the field-level soil read is unaffected.
- The full 365-day dispatcher wall-clock timing is from probe P3 (`end_phase {wake_in_days: 30}`).
