# Cherry orchard block (`cherry`) - FarmBench entity audit

Overall verdict: **Partially functional**.

- **Technical support: partially supported.** Establishment, training, crop load, dormant pruning, thinning, NAV, removal and the fruit-sale path are source-wired and post once. Four block tools (`prune_perennial_block`, `harvest_perennial_block`, `record_block_yield`, `remove_perennial_block`) have provider-facing schemas that omit `field_id` (H-01); care-window alert metadata has defects (M-01, M-02, L-01); and the tracked CH-06 NAV bucket mismatch is confirmed at bucket level (M-05).
- **Economic result: not viable within the 365-day horizon.** Cherry has the longest bearing horizon (5 years) while the scored run horizon is one year (`PERENNIAL_RUN_HORIZON_YEARS = 1`), so there is no cherry sale inside a single 365-day run. The block is a multi-year capital/NAV play; multi-year payback is plausible on paper but not established by one seed and was not runtime-probed.

Entity facts (source-verified in `PERENNIAL_PROFILES`): 1000 chill hours, dormancy days 355-65 (wrap), thinning days 105-165, bearing at 5 years, 2,000,000c/acre establishment, 10,000 lb/acre at 90c/lb, biennial strength 0.1, target crop load 68%, prune 26,000c/acre, thin 28,000c/acre.

Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. All evidence is **source-verified**; **runtime behaviour was not re-probed**.

## Finding counts

**Critical 0, High 1, Medium 5, Low 11** (see [findings-and-fixes.md](findings-and-fixes.md)).

## Files

- [Stage 01 - Identity, catalog exclusion and discovery](stage-01-identity.md) - Fully functional
- [Stage 02 - Establishment and block creation](stage-02-establishment.md) - Fully functional
- [Stage 03 - Training system and crop load](stage-03-training-crop-load.md) - Partially functional
- [Stage 04 - Dormant pruning and annual work](stage-04-pruning.md) - Fully functional
- [Stage 05 - Multi-year maturation and the bearing gate](stage-05-bearing-gate.md) - Fully functional (honest multi-year gate)
- [Stage 06 - Yield factor mechanics](stage-06-yield-factor.md) - Fully functional
- [Stage 07 - Harvest and grade](stage-07-harvest-grade.md) - Partially functional (schema gap; age-unreachable in one run)
- [Stage 08 - Sale and outlet gates](stage-08-sale-outlets.md) - Partially functional
- [Stage 09 - NAV, value and removal](stage-09-nav-removal.md) - Partially functional (CH-06 bucket mismatch)
- [Stage 10 - Alerts and observation](stage-10-alerts-observation.md) - Partially functional
- [Stage 11 - Failure modes and recovery](stage-11-failure-recovery.md) - Partially functional
- [Stage 12 - Profit, invariants and repeatability](stage-12-profit-invariants.md) - Partially functional (technically durable, not in-horizon viable)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
