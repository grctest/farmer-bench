# Findings and fixes - perennial orchard/vineyard farmer

Source-only audit; no runtime probe. F17-02 is treated as resolved per the prompt (`recordBlockYield` now validates `yieldScore` in [0,1]).

## F17-01 (High) - Multi-year blocks cannot bear inside the scored horizon

- Claim (source-verified): `PERENNIAL_PROFILES` sets bearing ages apple 4, grape 3, peach 3, cherry 5 (`src/farmbench/engine/perennial-blocks.ts:121,137,153,169`), while `PERENNIAL_RUN_HORIZON_YEARS = Math.ceil(DAYS_PER_CROP_YEAR/365) = 1` (`:110`). `harvestBlock` requires a bearing block, so a block established in the scored year can never be harvested in it (only the strawberry profile at `:190` bears in year one). This is a proved arithmetic impossibility, not a runtime observation.
- Effect: the perennial persona is a structural dead end within one season: capital goes in, NAV carries the structure, but no fruit can be sold. It is honestly disclosed (`bearsWithinHorizon`, payback alert), so it is not misleading - but it is still an advertised enterprise with no in-horizon payoff.
- Fix (product decision, not a horizon change): keep the disclosure, and add an in-horizon income path for capital already committed - e.g. a block-establishment cost-share/easement program, a nursery/transplant sale of the block's own propagation, or a harvestable one-year profile for more species. Code anchor: `perennialBlockView`/`perennialPaybackAlerts` plus `PERENNIAL_PROFILES` in `src/farmbench/engine/perennial-blocks.ts`.
- Positive regression: a newly established apple block reports `bearsWithinHorizon: false` and an in-horizon capital-recovery option with its enabling tool.
- Negative regression: the 365-day scoring horizon and bearing-age arithmetic are unchanged, and a bearing strawberry block still harvests and sells.
