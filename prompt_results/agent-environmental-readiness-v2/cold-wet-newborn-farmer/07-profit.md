# 7. Profit

Scope: does a fixed-seed 365-day year reward protecting young stock and punish
neglect through losses, or is neonatal protection cosmetic?

## What works

- **The audit year actually contains cold-wet risk.** A `--seed 1` sweep of
  `dailyWeather` over 365 days gives 220 days with `tMinC < 10 C`, 133 wet days
  and 44 days that are both freezing (`tMinC < 0`) and wet. Day 1 is itself
  `tMinC -1.8 C`, `precipMm 2.2` (runtime-probed via `dailyWeather`). The lens
  is reachable in a single season on the audit seed.
- **Protection changes realised head loss, not just deductions.** A 7-day
  newborn-window replay over all 359 possible lambing days on `--seed 1`
  (using the live `herdDiscipline`) gives:
  - open shelter + wet bedding: **mean 0.646 head lost per lambing**, worst case
    4 head on day 29;
  - barn + bedding refreshed (dry): **0 head lost** across every lambing day;
  - shelter (not barn) + dry bedding: 0; windbreak + dry: 1 over the year.
  With sheep costing about 25,000c/head at purchase (`buy_livestock` probe:
  20 head for 500,000c), a prevented newborn head is a real NAV swing.
- **Prices are published and one-off.** `manage_livestock action=shelter` charges
  open 0 / windbreak 8,000c / shelter 22,000c / barn 60,000c once per herd;
  `microclimate` charges 3,000c per brooder-temp change and 2,000c per
  creep-warmth change; `check_brooder` costs 900c per 7-day check;
  `husbandry_task task=bedding` costs 0c (0.5 h) in `CARE_TASK_SPECS`.
- **The assessment hits condition and yield too.** `assessColdWetNewborn`
  applies an `outputMultiplier` (down to 0.7) to both gain and yield, and
  `herdSufficiency`/`bodyConditionScore` (`src/farmbench/engine/livestock-depth.ts`)
  drift condition from health and feed, so protected and unprotected cohorts
  diverge in condition even when no animal dies.
- **The whole stack is settled at Night**, so the loss is in the books (see
  [06-mortality-settlement.md](06-mortality-settlement.md)).

## What is broken or missing for an AI agent

- **The profit edge is much smaller for tracked cohorts than the model
  suggests.** The 21-day creep window is inert after day 7, the brooder head-loss
  leg is zero for placed chicks, and `newbornHead` expires at day 3. On the
  actual hatchery/parturition paths, much of the advertised protection is a
  health/condition effect rather than a head-loss effect, so the NAV case is
  weaker than the assessment implies.
- **A year-long barn may not pay back on a small flock in one season.** The
  mean 0.646 head/lambing prevented on the seed-1 weather is ~16,000c at
  25,000c/head; a 60,000c barn needs roughly four lambings to break even. The
  agent can choose shelter/windbreak (cheaper) instead, but the cost/benefit
  readout is not published, so it must simulate.
- **A fixed 365-day season binds the value.** Because the persona runs one year
  and does not breed for genetics, protecting a single lambing cohort only pays
  if the lambing falls on cold-wet days; the agent cannot see a
  `choose-shelter-for-lambing-day` trade-off in any tool.
- **Costs are not countered by any protection signal in the P&L.** There is no
  `get_profit_levers` entry or NAV line linking "newborn protection" to avoided
  mortality, so the agent cannot tell whether the 60,000c barn earned its keep.
- **The welfare score treats unset creep as adequate** (`livestock-welfare.ts`),
  so the scorecard can be blind to a missing protection even while the animal
  welfare premium is computed from it.
- **A full 1,460-tick public-tool season was not replayed**; the economic
  numbers above are from the weather and live `herdDiscipline` path, not from a
  finished year of NAV. The direction is real; the exact year-end delta for a
  scripted agent is unmeasured.

## How to fix it

- Fix the coverage gaps in F-01..F-04 so the advertised head-loss edge actually
  lands on placed chicks and tracked piglets; that is what makes the automated
  cost/benefit honest.
- Publish a small `newbornProtection` projection in `get_herd_status` (cohort
  head, exposure level, current protection, `expectedHeadLossPerNight`,
  `costPerPhase`) so an agent can compare the shelter/bedding spend against the
  expected loss before committing.
- Add the `shelter`/`creep`/`brooder` costs and the avoided-mortality line to
  the relevant `get_nav_breakdown` section or `get_profit_levers` so the P&L
  narration matches the settlement.
- Treat unset creep as inadequate for swine/confinement in
  `livestock-welfare.ts` so the welfare premium cannot hide a missing creep
  zone.

## Evidence

- Source: `src/farmbench/engine/livestock-ration.ts#assessColdWetNewborn`,
  `#assessBrooder`, `#assessCreepZone`;
  `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline`;
  `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`;
  `src/farmbench/engine/livestock-depth.ts#bodyConditionScore`;
  `src/farmbench/tools/livestock/registry-livestock-followups.ts`
  (`shelterFollowup` fees); `src/farmbench/tools/livestock/registry-livestock-husbandry.ts`
  (`microclimateLivestock` fees); `src/farmbench/engine/care.ts`
  (`CARE_TASK_SPECS`); `lat.md/livestock.md`,
  `lat.md/nutrient-herd-detail.md`.
- Runtime: `--seed 1` 365-day `dailyWeather` sweep; 359-lambing-day × 7-day
  `herdDiscipline` replay; dispatcher `buy_livestock` price (20 sheep =
  500,000c); shelter/microclimate fee results; brooder and creep tick probes.
- Not runtime-probed: a full 1,460-tick dispatcher season with finance and
  markets.

## Stage verdict

**Partial.** A fixed-seed year does reward protecting young stock and punish
exposure — there is a real, material head and condition loss to prevent — but
the remaining coverage and visibility gaps mean an AI agent cannot reliably
capture that edge end-to-end for a tracked cohort.
