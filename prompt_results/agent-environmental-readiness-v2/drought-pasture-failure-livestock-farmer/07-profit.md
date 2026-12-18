# Stage 7 - Profit

Does a fixed-seed 365-day year reward drought preparation and punish neglect?

## Assessment

- The drought economics are real in the engine: 1.5x water demand, 10% pasture
  regrowth plus standing-forage wither, reserve depletion and drought-driven
  mortality on the loss side; hay/silage purchases, aid, insurance and
  destocking on the recovery side. Each settles through the herd, ledger and
  NAV paths verified in stages 2-6.
- The committed reference year is unprofitable on every seed: attempts 1-3 in
  `docs/reference/scripted-year-baseline.json` have `profitable: false` with
  `profitCents` -23,045,970 / -27,508,202 / -16,597,981 and terminal NAV
  12,064,668 / 7,602,436 / 18,512,657 cents (**committed-artifact**). The
  benchmark's own fallback is least-loss ranking (`lat.md/scoring.md` line 61),
  so "turn a profit" is not the baseline outcome for this farm.
- The `drought-pasture-failure-livestock-farmer` counterfactual in the same
  artifact is `deltaCents: 142479`, `pass: true` on seed 3
  (**committed-artifact**), but its arms are a soil N/P/K patch, not a drought
  event, water reserve or aid claim (`src/farmbench/runner/lifecycle-drivers-environmental.ts`
  lines 918-924). It therefore does not demonstrate that drought preparation
  pays; it demonstrates that fertile soil prices higher.
- No fixed-seed 365-day run was executed for this re-audit (compute limit), so
  the size of the drought edge - how much mortality 1.5x water actually causes,
  whether aid offsets it, and whether a prepared herd beats an unprepared one -
  is unverified at runtime.

## What would decide it

A fixed-seed run with an armed `drought` event (via `arm_disaster_campaign
eventId=drought`), one herd, and two arms: prepared (full reserves, aid filed,
destocked by half) versus neglect. Compare terminal NAV and mortality. Today
the audit harness only has the soil-fertility lens, so that comparison does not
exist.

## Assessment of the edge

The loop is live and consequential, but the agent's information edge is
damaged: the herd read says no drought during an event (H1), reserve days are
overstated (M1), the documented severe drought is inert (H2), and the aid claim
is not expressible from the advertised schema (H3). Fixing those is worth more
than any further multiplier tuning.
