# Strawberry planting block (`strawberry`) - FarmBench entity audit

Overall verdict: **Partially functional**.

- **Technical support: partially supported.** This is the only perennial that can complete an in-year cycle: establish, prune, harvest, sell and remove are all source-wired, and the harvest path is reachable after the establishment day. Four block tools (`prune_perennial_block`, `harvest_perennial_block`, `record_block_yield`, `remove_perennial_block`) have provider-facing schemas that omit `field_id` (H-01); care-window alert metadata has defects (M-01, M-02, L-01); thinning at target is cost-only (M-03); and the structures NAV bucket differs from the removal salvage basis (M-05).
- **Economic result: in-year viable on provisional source arithmetic, not established.** With the dormant prune done, a first-year harvest is about 684,600-705,800c against 612,000c of establishment + prune cost (positive margin); without the prune it is about 494,700-509,900c (net loss), because the unpruned factor also drops the grade to US No. 2. The yield/price are `FAST_BEARING_PERENNIAL_PROVISIONAL` plan estimates with a 50% haircut, disclosed on the profile and carried on the lot - one seed cannot establish profitability and nothing was runtime-probed.

Entity facts (source-verified in `PERENNIAL_PROFILES`): 400 chill hours, dormancy days 340-60 (wrap), thinning days 90-150, bearing at 1 year, 600,000c/acre establishment, 14,000 lb/acre at 110c/lb, biennial strength 0.05, target crop load 75%, prune 12,000c/acre, thin 18,000c/acre.

Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. All evidence is **source-verified**; **runtime behaviour was not re-probed**.

## Finding counts

**Critical 0, High 1, Medium 5, Low 11** (see [findings-and-fixes.md](findings-and-fixes.md)). ST-01 (provisional yield/price) is an accepted, disclosed limitation, not a defect.

## Files

- [Stage 01 - Identity, catalog exclusion and discovery](stage-01-identity.md) - Fully functional
- [Stage 02 - Establishment and block creation](stage-02-establishment.md) - Fully functional
- [Stage 03 - Training system and crop load](stage-03-training-crop-load.md) - Partially functional
- [Stage 04 - Dormant pruning and annual work](stage-04-pruning.md) - Fully functional
- [Stage 05 - Multi-year maturation and the bearing gate](stage-05-bearing-gate.md) - Fully functional (in-year bearing)
- [Stage 06 - Yield factor mechanics](stage-06-yield-factor.md) - Fully functional
- [Stage 07 - Harvest and grade](stage-07-harvest-grade.md) - Partially functional (schema gap; in-year reachable)
- [Stage 08 - Sale and outlet gates](stage-08-sale-outlets.md) - Partially functional
- [Stage 09 - NAV, value and removal](stage-09-nav-removal.md) - Partially functional (NAV/salvage bucket gap)
- [Stage 10 - Alerts and observation](stage-10-alerts-observation.md) - Partially functional
- [Stage 11 - Failure modes and recovery](stage-11-failure-recovery.md) - Partially functional
- [Stage 12 - Profit, invariants and repeatability](stage-12-profit-invariants.md) - Partially functional (in-year margin on provisional arithmetic)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
