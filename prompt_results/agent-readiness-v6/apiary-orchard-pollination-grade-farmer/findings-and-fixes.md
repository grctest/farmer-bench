# Findings and fixes - apiary-to-orchard pollination-grade farmer

Fixed setup: seed `42`, ruleset `realism_v1`, scenario "standard diversified farm", horizon 365 days. Orchard bearing status matters: a fresh apple block bears in 4 years. Runtime not re-probed; findings source-verified.

Counts: Critical 0, High 0, Medium 2, Low 0.

## F106-01 (Medium) - Fresh orchard blocks cannot bear within the horizon

- Evidence class: source-verified.
- Where: `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES` (bearing ages 4/3/3/5/1), `#harvestBlock` (`NOT_BEARING` below bearing age), `#perennialBlockView` (`yearsToBearing`, `bearsWithinHorizon`, `noMonetizationPath`); `get_perennial_status` in `src/farmbench/tools/registry/perennial-blocks.ts`.
- Why: a block established in year 0 on the opening farm reaches bearing only in years 3-5 for apple/grape/peach/cherry, while every run is 365 days (one year). The strategy can only operate from an already-bearing opening block; a student who plants one gets no fruit, no pollination-relevant harvest, and only the disclosed horizon warning. This is a structural limitation of the scenario, not a hidden bug (the status card reports it).
- Fix: seed at least one bearing orchard block in the opening scenario for this lens (or publish a benchmark-horizon bearing override in `PERENNIAL_RUN_HORIZON_YEARS` handling), and keep the status card's `bearsWithinHorizon` disclosure.
- Positive regression: establishing an apple block in year 0 reports `bearsWithinHorizon: false` and harvest refuses `NOT_BEARING` through the year.
- Negative regression: an established bearing apple block harvests a fruit lot in the same season.

## F106-02 (Medium) - Bloom-spray breach does not dock fruit grade

- Evidence class: source-verified.
- Where: `src/farmbench/engine/crop-completion-harvest.ts` (bloom-spray branch at lines 1079-1099), `src/farmbench/engine/crop-quality.ts#beeHazardYieldFactor` (lines 2040-2046); apiary counterpart `src/farmbench/engine/apiary-quality.ts#beekeeperFallout`.
- Why: when a completed flowering-stage insecticide coincides with foraging colonies, harvest only multiplies the yield by 0.88 and stamps `beeHazardLoss`. No grade cap, grade factor or quality-overlay change reaches the fruit lot, so the orchard's product grade is identical to an unsprayed block. The apiary side is priced through standing hit, fee dock and colony health. The prompt's stage-4 intent is that the breach price the whole relationship, and the fruit-grade leg is missing.
- Fix: extend `beeHazardYieldFactor`'s outcome (or the harvest grade selection in `crop-completion-harvest.ts`) to return a grade cap for pollinator-dependent fruit when `sprayedAtBloom && coloniesForaging` (for example cap at the next grade down / `US No. 2` for apples), and document it in `lat.md/crops.md#Orchard and perennial husbandry`.
- Positive regression: an apple block with rented hives sprayed with insecticide at full bloom yields a strictly lower-grade lot than the same block without the spray.
- Negative regression: a fungicide pass at bloom, or an insecticide pass with no foraging colonies, leaves the grade unchanged.

## Prior F106 items

- Apiary booking-fee/contract seams are live and once-keyed (`apiary-booking-fee.ts`), and graded-lot NAV has one authority at `computeNav`; not re-reported as open.
