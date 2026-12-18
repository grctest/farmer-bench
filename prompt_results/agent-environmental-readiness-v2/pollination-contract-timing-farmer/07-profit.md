# Stage 7 - Profit

Re-audit, static assessment; no fixed-seed 365-day run was executed.

## What the code implies

- Contract timing is economically live: a calibrated fee per hive
  (`CALIBRATED_APIARY.pollinationContractCentsPerHive` 6500-9000), a 25%
  booking advance received at acceptance, pro-rata delivery, spray fallout and
  colony reservation that removes hives from the farm-wide honey pool during
  the window (`activePollinationContractColonyIds`, `effectiveHives`).
- The edge the agent is supposed to have - accept only offers whose window
  matches bloom and deliver hives to that field - is only partly rewarded:
  - overlap is a binary gate, not a graded factor (H2);
  - the end-day flowering conjunct can turn a real overlap into a booking
    (H2);
  - the risk and forage multipliers are fixed or end-day-dependent and are
    hidden at acceptance (M3);
  - coverage counts colonies, not effective hives (M11);
  - acceptance relocates hives for free, removing the main cost of delivery
    (H1).
- A next-year contract accepted inside the one-year horizon books a 25%
  advance that is never settled or reversed (H3). That is profit from signing,
  not from timing.
- The booking fallback keeps the 25% advance for no delivery, by design
  (`lat.md/livestock.md` lines 77-85), so the downside of a missed window is
  bounded at "no more than the advance" while the upside needs a delivered
  contract to beat it.

## Evidence limits

- No season run was executed, so no claim about a fixed-seed year's profit is
  made here.
- `docs/reference/scripted-year-baseline.json` (`lensCounterfactuals`) has an
  entry for this lens (seed 3, metric NAV, `deltaCents: 70000`, `pass: true`).
  It is **committed-artifact** only: the entry is a synthetic lot-value
  counterfactual (90,000c vs 20,000c honey lot, `timed` vs `missed`,
  `lifecycle-drivers-environmental.ts` lines 999-1006), not a played season,
  so it does not show that a 365-day year rewards timing.
- The same baseline's three reference attempts are all unprofitable
  (profit -23,045,970 / -27,508,202 / -16,597,981 cents for seeds 1-3),
  which is context for the whole run, not this lens.

## Assessment of the edge

Timing is live and consequential, but the reward is coarse: one overlapping
day, thirty overlapping days and a clean delivery can all land on the same
fee factor, and a mistimed acceptance can still collect the booking advance.
Pricing overlap, removing the end-day trap, requiring a real hive move and
refusing future-year acceptance would turn timing into a skill instead of a
free option.
