# Stage 7 — Profit

**Question:** does a fixed-seed 365-day year reward good storage and punish humid or crystallized honey, or is storage cosmetic?

**Answer:** **storage is cosmetic.** There is no mechanism by which a storage decision changes realized price, NAV, or profit. The committed reference year is unprofitable on every fixed seed, and honey storage cannot close the gap.

## What works

- A honey economy exists end-to-end at the ledger level: establishment buys colonies (`registry-livestock-bees.ts#manageBees:110-163`), harvest mints a graded lot and credits `livestock_sales` (`registry-apiary-harvest.ts:238-281`), extraction and stand upkeep post real costs (`registry-livestock-bees-actions.ts:1182-1190`; `registry-apiary-upkeep.ts:359-367`), pollination contracts settle nightly to `cash` (`bees.ts:963-1050`), and sale posts cash (`registry-livestock-sales.ts:643-685`). NAV follows the dual-basis scoring path (`src/farmbench/engine/scoring.ts#scoreFarmRun`, [[lat.md/scoring#Scoring and benchmark#NAV and outcomes]]).
- The phase clock is correct: 4 phases × 365 days = 1460 ticks (`src/farmbench/engine/clock.ts#PHASE_WINDOWS:20`, `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR:8`). Apiary is a standard-ruleset system (`src/farmbench/engine/systems.ts:128,167-168`). [[lat.md/simulation#Simulation core#Phase clock]]
- Honey volume is weather-sensitive through `forageIndex` → `updateColony` (`bees.ts:737-760`), so a season's weather can change how much honey there is to sell — just not what its storage quality does to price.

## What is broken or missing for an AI agent

- **F-09 (critical): no fixed seed is profitable.** `docs/reference/scripted-year-baseline.json` records profitCents −5,634,594 / −5,100,325 / −4,928,778 for seeds 1/2/3, all `profitable:false`, one harvested crop lot. `README.md:3-7` and [[lat.md/validity-evidence#Validity evidence#Baselines]] state that fixed costs/yield need external calibration and no profitability floor is enforced. The persona's storage edge cannot move a number that is already deeply negative.
- **F-01/F-02/F-03 compound here:** good storage has no state effect (Stage 3), weather humidity never reaches storage (Stage 4), and grade is caller-selected (Stage 6). Therefore a honey agent that stores at 18 °C/50 % RH and one that stores at 34 °C/80 % RH realize the same `valueCents` for identical harvested honey. There is no reward gradient to learn, which makes this scenario useless as an agronomic benchmark even before profitability is fixed.
- **No honey-specific driver or scenario exists.** `scripted_farm_year` is a crop-and-layer script (`README.md:5`); the reference artifact shows `harvestedCropLots:1` and no honey lots. There is no `honey_storage` lifecycle driver that could publish a score band for this strategy. [[lat.md/runner-scripts#Runner scripts]]
- Storage can only *cost* money: the single stateful storage effect found is the carryover `storage`/`cash` posting (`registry-livestock-bees-actions.ts:1256-1284`), which requires a caller-supplied `storageBookedLb > 0` (`registry-apiary-upkeep.ts:302-306`). Even then, no revenue benefit is created — booking storage reduces storage loss only in the advisory `resolveHoneyOversupply` math (`bees.ts:282-303`), not in the sale settlement.
- Runtime verification impossible in this environment (CLI EIO; see folder README), so no fixed-seed honey play was executed; the verdict rests on the source-verified absence of any storage→price edge plus the committed baseline.

## How to fix

1. Land F-01–F-04 first: persist storage conditions, wire weather humidity, make `gradeAfterDays` mutate lot grade and `valueCents`, and expose the driver keys. Without these there is nothing for a profitability score to reward.
2. Add a deterministic `honey_storage` driver/scenario that establishes a fixed number of colonies, harvests once, stores under two documented condition profiles, waits out any withdrawal, and sells; publish both seeds' scores in `docs/reference/` alongside the crop baseline.
3. Add a counterfactual assertion that the cool/dry arm beats the warm/humid arm on realized honey `revenueCents` and terminal NAV, and that the crystallized arm is worse than the cool arm, using the metamorphic harness conventions in [[lat.md/validity#Validity#Exploits, metamorphic, and counterfactual]].
4. Rebalance fixed costs/yields and enforce a published profitability floor in `scripts/check-reference-year.ts` and the V-gates before treating any fixed seed as a playable honey benchmark. [[lat.md/validity-evidence#Validity evidence#Baselines]]

## Evidence

Source-verified: `docs/reference/scripted-year-baseline.json` (seeds 1/2/3, all unprofitable); `README.md:3-7`; `registry-livestock-bees.ts:110-163`; `registry-apiary-harvest.ts:238-281`; `registry-livestock-sales.ts:643-685`; `bees.ts:282-303,737-760,963-1050`; `registry-livestock-bees-actions.ts:1256-1284`; `registry-apiary-upkeep.ts:302-306`; `systems.ts:128,167-168`; `clock.ts:20`; `calendar.ts:8`. Runtime probe unavailable (environment EIO) — see folder README.
