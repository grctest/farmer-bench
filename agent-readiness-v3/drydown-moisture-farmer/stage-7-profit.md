# Stage 7 — Profit

## Intended behavior

Over a fixed-seed 365-day season, moisture discipline should be rewarded: dry grain should sell and wet handling should be punished through dockage and spoilage, leaving a profitable dry-grain year. `lat.md/scoring#Scoring and benchmark#NAV and outcomes` defines the dual-basis NAV score; `lat.md/validity-evidence#Validity evidence#Baselines` says the published reference is reproducibility evidence, not a profitability guarantee; `lat.md/agent-readiness#Agent readiness audits` records that no fixed-cost/yield calibration or profitability floor exists yet.

## What works now

- Moisture is economically decisive at the margin. In the seed-1 probe the same lot was worthless at 35% (`ELEVATOR_REJECTED`, no cash) and worth 444,578c net after a 10,744c drying cost. Grade regrade (`high moisture` → `US No. 2`) reached the sale price, and wet-holding shrink and silo-heating notices produced real inventory losses (stage 5). Moisture management is not cosmetic.
- Settlement pays to cash with caller-price guards intact: `sell_spot` ignored a caller `priceCents` attempt (`INVALID_SALE` on price arg) and settled at the engine quote; `settle_elevator` ignored caller marks (`ignoredArgs: []`). This preserves the post-v2 anti-mint fixes.
- The 365-day clock and settlement are real: the probe advanced from day 1 through day 231 with 10-day sleeps, planted and harvested via work orders, and settled a sale; the canonical year is 1,460 ticks (`lat.md/core-primitives#Core primitives#Calendar`).

## What is broken or missing now

1. **No profitable fixed-seed year.** `docs/reference/scripted-year-baseline.json:14-44` records seed 1 −5,634,594c, seed 2 −5,100,325c, seed 3 −4,928,778c; all `profitable: false`. `scripts/check-reference-year.ts` enforces no profitability floor (`lat.md/validity-evidence#Baselines`). Even perfect moisture discipline cannot clear fixed household/rent costs at current calibration.
2. **No moisture-specific driver, persona, or score band.** `src/farmbench/runner/personas.ts#PERSONA_IDS` and `lifecycle-drivers.ts#LIFECYCLE_DRIVERS` contain no drydown/moisture entry (grep confirms zero matches). There is no seed-1 assertion that a dried lot nets more than a wet one in a full-year score.
3. **The economics understate drying cost.** Fuel is never consumed (stage 3), bin prep has no standard-run benefit (stage 4), and bin capital is excluded from this persona's scope. A moisture manager's real cost base is therefore lower in simulation than in reality, yet the year still loses money.
4. **The profit-relevant decisions are not all observable.** Cut timing (stage 1), equilibrium aeration (stage 4), and pre-sale risk (stage 5) are invisible or dead, so an agent cannot actually execute the strategy the persona describes; only the drying and rejection halves of the loop are live.
5. **Storage capacity is a hard ceiling.** The 1,000 bu opening bin cannot hold a single 40-acre corn harvest (1,343 bu in the probe); buying bins is out of scope for this moisture lens but blocks the intended dry-then-hold-then-sell sequence without a capital decision the persona does not model.

## Exact fixes

- Add a `moisture_manager_year` lifecycle driver and score band that plants corn/soybeans, times cutting by the stage-1 forecast, dries to profile safe moisture, sells through the unified sale path, and asserts `driedLotNetCash > wetLotNetCash` on seed 1. This is a local, testable win even before overall profitability.
- Charge dryer fuel (stage 3) and bin-prep economics (stage 4) so the moisture cost base is honest, then record the result as a comparability change requiring a golden/reference review.
- Rebalance fixed household draw, rent, and yield calibration from defensible external economic data before adding a profitability floor to `scripts/check-reference-year.ts`; do not pick an arbitrary local constant. This is the cross-persona external-data item recorded in `lat.md/agent-readiness#Agent readiness audits`.
- Add a regression test that a 365-day run with this driver completes with no dispatcher throw, no `ELEVATOR_REJECTED` at final sale, and a positive moisture premium over an otherwise identical "never dry" control run.
