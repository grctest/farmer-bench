# Stage 7 — Profit

**Prompt requirement:** does a fixed-seed 365-day year reward overwintering strong colonies and punish neglect, or is winter loss cosmetic?

## What works

- Consequences reach cash/NAV: winter feed purchases post `apiary`/`inventory` entries (`bees.ts:1258-1277`), pollination settlements post `cash`/`livestock_sales` and update `finance.cashCents` (`bees.ts:1389-1407,1477-1483`), honey lots sell through graded sale paths (`tools/livestock/registry-livestock-sales.ts`), and `honeyGrade` carries a signed NAV adjustment at `HONEY_GRADE_BOOK_CENTS = 20,000` per colony (`src/farmbench/engine/scoring.ts:226-234,343-349`).
- Colony `valueCents` is recomputed from population, health and siting each tick (`bees.ts:1167-1173`), so weak survivors and hazardous siting reduce book value.
- Scoring is dual-basis (`lat.md/scoring#NAV and outcomes`), and `environmentalQualityCents` feeds NAV (`scoring.ts:365-367,438,784`).
- Read-only probe of `docs/reference/scripted-year-baseline.json`: seeds 1/2/3 profit −470,673 / +883,993 / +1,511,275 cents, flags false/true/true consistent with recomputed profit; `scripts/check-reference-year.ts` enforces flag agreement (design [[lat.md/validity-evidence#Baselines]]).

## What is broken / missing for an AI agent

- **No fixed-seed apiary strategy exists.** `apiary_season_loop` only calls `manage_bees {action:'inspect'}` (`src/farmbench/runner/lifecycle-drivers.ts:765-772`); the scripted reference driver contains no bee actions, and the opening state has `apiary: []` (`src/farmbench/engine/scenario.ts:501`). There is no published `winter_survival` driver or paired careful-vs-neglect counterfactual for this lens.
- The `environmental_steward` / `environmental_neglect` drivers transform structures, fields and neighbour standing but not apiary state (`runner/lifecycle-drivers-environmental.ts:126-154`); the `honey_grade` lens is only evaluated as a direct NAV field override in scoring tests (`environmentalLensCounterfactual`, `:66-82,98-115`), not through a season of bee tool calls.
- The reference-year `mechanicScenarios` list has no pollination, honey, winter-loss or mite scenario, so no published fixed-seed experiment isolates overwintering skill.
- README profit figures (−478,835 / +945,707 / +1,469,650) disagree with the committed baseline; doc drift.
- Because feed-deficit winter-loss modulation is dead (stage 2), the strongest neglected-winter penalty (extra loss share) does not reach NAV.

## How to fix

1. Add a `winter_survival` lifecycle driver that establishes colonies, buys syrup/treatments/queens, feeds/treats/requeens before day 240, accepts a field-timed pollination contract, harvests and sells; publish its NAV band on seeds 1–3.
2. Add a paired careful-vs-neglect counterfactual on seed 1 asserting more `springSurvivors`, higher `effectiveHives`, higher pollination settlement and higher terminal NAV in the careful arm; wire it into `evaluateReference` / the lifecycle gate.
3. Add reference-year mechanic scenarios for winter preparation, pollination timing, Varroa treatment and siting.
4. Align README profit figures with `docs/reference/scripted-year-baseline.json`.
