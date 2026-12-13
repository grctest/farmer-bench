# Stage 2 - Winter survival curve: is the calibrated loss curve live?

Verdict: **PARTIAL** - the calibrated loss band feeds the roll, but
`apiaryWinterSurvivors` is only a notice.

## Evidence

- `CALIBRATED_APIARY` (`calibrated-livestock.ts` 375-386) publishes winter loss
  25-35%, a 60 lb/hive reserve, surplus honey 55-75 lb, Varroa treatment 800c/hive
  with 80-95% efficacy and 56-day withdrawal, 45c queen replacement and
  6,500-9,000c pollination.
- `apiaryWinterSurvivors(hives)` (`calibrated-livestock.ts` 405-412) returns
  `hives * (1 - midpoint loss)` - and it is used **only** in the
  `APIARY_WINTER_LOSS` notice text (`bees.ts` 1585, 1632). No colony is removed
  by it.
- The real removals are per-colony seeded rolls at day 365 night against
  `winterLossFraction` (`bees.ts` 1575-1636). That function (`calibrated-livestock.ts`
  453-470) uses the same band midpoint as its base (`(min+max)/2/100` = 0.30)
  plus `0.2 * feedShare + 0.25 * miteShare + 0.15` if queenless, clamped to 0.9.

So the calibrated band is live through `winterLossFraction`'s base, while the
survivor-count helper is advisory, exactly as `lat.md/livestock.md` describes
projections.

## What is broken for an agent

- The notice promises "calibrated expectation X survivors" while the actual
  count is a series of independent Bernoulli rolls; the two can diverge
  substantially with few colonies, and the agent may read the notice as a
  forecast. The notice does say "advisory, removals are per-colony rolls"
  (`bees.ts` 1632), which mitigates it.
- `winterLossFraction` is not exposed anywhere before the roll, so the agent
  cannot see that its mite load is adding 25 percentage points to its loss
  chance.

## Fix

- Publish the per-colony loss fraction as an advisory in winter prep and keep
  the notice text distinct from it (F37-L1).
