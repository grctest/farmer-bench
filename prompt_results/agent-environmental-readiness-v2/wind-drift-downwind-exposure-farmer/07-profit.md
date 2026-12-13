# Stage 7 - Profit

Question: does a fixed-seed 365-day year reward wind-smart timing and punish drift damage to standing, or is drift cosmetic?

## Mechanically

- A drift complaint docks neighbour standing by roughly 6-9 points, which moves neighbour terms by about +/-0.5% around the 50 baseline (`communityStandingMultiplier` 0.95-1.05) and terms by 0.001 per point from 50.
- There is no cash fine for a drift complaint; the cost is terms, standing and (optionally) repriced spray bills. That makes the profit signal small but real.
- Wind-smart timing can avoid complaints: the roll probability rises with deposition and risk, and a same-day spray guard halves it.
- Because the deposition leg and risk leg use opposite direction conventions (WD-01) and booking reads different weather from settlement (WD-02), timing advice can be wrong about which neighbour is exposed, which weakens the reward for correct timing.

## Evidence

- No settled drift-versus-no-drift NAV comparison exists. The published `wind-drift-downwind-exposure-farmer` counterfactual lens is a `soilLens` over `soil.N/P/K + organic matter` (`runner/lifecycle-drivers-environmental.ts`) - a generic soil proxy, not a drift event, wind, geometry or complaint measurement (WD-11).
- The committed scripted-year reference is unprofitable on all three seeds, so a drift-planning profit edge is not demonstrated.
- [Not re-probed] No fixed-seed 365-day run was executed.

## Verdict

Not cosmetic (standing and terms move), but not demonstrated to be profit-consequential either: the only published evidence is a soil proxy, and the continuous signal is internally inconsistent enough that wind-smart timing is not reliably rewarded.
