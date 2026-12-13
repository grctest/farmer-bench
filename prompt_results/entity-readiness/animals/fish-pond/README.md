# Fish pond / aquaculture (`fish`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/animals-10-fish-pond.md`
Rules: `prompt_results/_rerun/RULES.md` (source-only, no full test suite, no runtime probe).
Evidence base: **source-only**. No fixed-seed year was run; no dispatcher probe; no live model provider.
Run configuration if one is later executed: seed 1, ruleset `realism_v1`, opening scenario with one owned field and a pond, horizon 365 days.

## Overall verdict

**Partially functional.**

- **Technical support: partially functional.** Fish is a bounded enterprise (not a catalog species), with real capital, stocking caps, nightly growth/mortality/water/disease, paid care/aeration/treatment/repair, a harvest work order, graded inventory and a sole sale outlet. The loop is held back by: grade-C lots that can never be sold or disposed of (FP-06), stocking capital that is never relieved from the ledger (FP-05), season bounds that gate only stock/harvest (FP-07), and pond care that does not bind labour (FP-02).
- **Economic result: not established.** No fixed-seed pond year was run. Source arithmetic (1 acre = 400,000c capital, 500 fingerlings = 150,000c stocked/fed, ~500c/day care, 1.5 lb/fish at 500c/lb and 1.1/1.0/0.85, 0.5%/day mortality floor) suggests a positive operating margin only when most of the crop reaches A/B grade and most fish survive; a C-grade crop is unsellable. That is arithmetic, not a profitability proof.

Findings: 12 active (0 Critical, 1 High, 3 Medium, 8 Low) - see [findings-and-fixes.md](findings-and-fixes.md).
Method and limitations: [verification.md](verification.md).

## Stage documents

| Stage | Document |
|---|---|
| 1. Identity and acquisition | [stage-01-identity-acquisition.md](stage-01-identity-acquisition.md) |
| 2. Pond siting and water | [stage-02-water-siting.md](stage-02-water-siting.md) |
| 3. Feed and nutrition | [stage-03-feed-nutrition.md](stage-03-feed-nutrition.md) |
| 4. Water quality, weather and season chain | [stage-04-season-chain.md](stage-04-season-chain.md) |
| 5. Health, mortality and biosecurity | [stage-05-health-mortality.md](stage-05-health-mortality.md) |
| 6. Lifecycle timing | [stage-06-lifecycle-chain.md](stage-06-lifecycle-chain.md) |
| 7. Daily chores | [stage-07-daily-chores.md](stage-07-daily-chores.md) |
| 8. Harvest execution and grading | [stage-08-harvest-grading.md](stage-08-harvest-grading.md) |
| 9. Sale, price by grade, unsellable fish | [stage-09-sale-price.md](stage-09-sale-price.md) |
| 10. Byproducts and pond aftermath | [stage-10-residues.md](stage-10-residues.md) |
| 11. Death, disposal and disease failure | [stage-11-death-disposal.md](stage-11-death-disposal.md) |
| 12. Profit, invariants and repeatability | [stage-12-profit-invariants.md](stage-12-profit-invariants.md) |

## Key entry points

- Engine - `src/farmbench/engine/animal-enterprises.ts#buildFishPond`, `#stockFishPond`, `#advanceAquacultureNight`, `#createFishHarvestWorkOrder`, `#harvestFishPond`, `#sellFish`, `#careForFishPond`
- Tools - `src/farmbench/tools/registry/crop-animal-expansion.ts` (orders 149-153, 152.5-152.7)
- Tick - `src/farmbench/engine/systems.ts#createAquacultureSystem` (slot `aquaculture`, Night only)
- Season - `src/farmbench/engine/lifecycle-chains.ts#AQUACULTURE_SEASON_CHAIN` (days 60-330)
