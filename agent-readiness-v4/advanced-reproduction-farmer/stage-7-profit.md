# Stage 7 — Profit (v4, seed 1)

**Still-open (AR-08).** The v3 seed-1 365-day probe left NAV exactly one 32000c protocol worse than no-op; that probe was **not re-run** in v4, and the structural reasons remain: calving adds generic head but no value/NAV term (`src/farmbench/engine/livestock-breeding.ts:256-266`), timing is not punished (AR-05), timed AI is not a priced advantage (AR-02), ET carries no genotype value (AR-03/AR-07), and an un-fed herd collapses before calving. AR-01's fix makes the herd sustainable, which may change the *magnitude* of the gap but not the absence of a reward term.

**Still-open (AR-10).** `src/farmbench/engine/advanced-reproduction.ts#breedable:99-103` still excludes `feedlot` (though `breed` accepts it and `herdBreedingSpecies` maps feedlot→cow at `livestock-breeding.ts:270-286`), and the catalog still has no `goat`/`doe` species id, making that `doe` branch unreachable.

**Baseline note.** `docs/reference/scripted-year-baseline.json` seed 1 remains unprofitable (`profitCents:-478835`); fixed-cost/yield calibration is external-data per `lat.md/agent-readiness.md#Final remediation pass`. Do not invent constants.

**Fix.** Price offspring at calving, add timing economics (AR-05), make timed AI a priced advantage (AR-02), propagate genetics (AR-03/AR-07), and publish a feed-maintained reference baseline after external calibration. Source+doc verified, runtime not re-probed.
