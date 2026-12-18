# Stage 7 - Profit

Re-audit: static source read, no runtime probe. No fixed-seed 365-day run was
executed.

## Assessment

- Neonatal protection is economically consequential in the code: shelter
  costs 8,000/22,000/60,000 cents (windbreak/shelter/barn), brooder temperature
  3,000 cents on change, creep warmth 2,000, ventilation 4,000, predator
  proofing 5,000 (`registry-livestock-husbandry.ts` lines 1236-1251;
  `registry-livestock-followups.ts` lines 1021-1027), while losses remove head,
  book value and future production (`src/farmbench/engine/livestock.ts` lines
  577-590, 671-681). Bedding, the main newborn protection, costs no cash at all
  (Low - N9).
- The loss side is badly calibrated in places: an unwarmed creep zone can take
  25% of the herd per night while it applies, and the brooder chore can force
  2%/night for weeks (High - N1, N2). Protection therefore dominates neglect
  so strongly that the "trade-off" is mostly one-sided; the agent's edge is
  remembering to act, not choosing how much to spend.
- **The committed evidence does not validate this lens.** In
  `docs/reference/scripted-year-baseline.json` the `cold-wet-newborn-farmer`
  entry reports `deltaCents: 418333, pass: true`, but its careful/control
  hashes are identical to eleven other lenses - the driver is a generic
  herd health/value patch (`src/farmbench/runner/lifecycle-drivers-environmental.ts`
  lines 762-771, 895-898) that never touches bedding, brooder, creep or weather
  (Medium - N8). No `mechanicScenarios` entry covers cold-wet newborns.
- Reference seeds are unprofitable in the scripted year baseline
  (`profitCents` -16.6M to -27.5M for seeds 1-3) - **committed-artifact** -
  but that baseline is a whole-farm scripted driver, not a cold-wet newborn
  run, so it says nothing specific about this lens.

## Assessment of the edge

The protection loop is live and consequential for aggregate herds, and the
protection levers are cheap relative to the losses they prevent. Whether a
365-day year *rewards* protecting young stock cannot be answered from the
committed evidence: the only cold-wet lens counterfactual is generic. Fixing
the newborn cohort (N1), the brooder chore (N2) and the lens driver (N8) is
what would make the profit question testable.
