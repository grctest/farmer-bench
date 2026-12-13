# Stage 1 - Orientation: strength, stores, queen and mites before winter

Verdict: **WORKS**.

## Evidence

- `get_apiary_quality` (`foundation.ts` 757-870) reports health, population,
  honey kg, mite level, queen status, feed ETA, withdrawal state, split
  readiness/blockers, `winterRisk` (`deriveWinterRisk`) and mite dynamics per
  colony.
- `deriveWinterRisk` (`bees.ts` 356-367) bands risk from reserve
  (syrup + honey), recorded feed deficit, sustained dearth, mite load above
  0.25, and a zero spring-survivor marker.
- Apiary alerts (`bees.ts` 854-978) publish dead colony, low health, mite
  (with brood-season percentage and treatment enabling tool), feed ETA below
  14 days, starvation dearth, queenless and split-ready alerts.
- The split gate (`apiary-gates.ts#splitGate` 87-124) publishes blockers
  including season timing, and `manage_bees split` enforces the same gate
  (`registry-livestock-bees-actions.ts` 1032-1046).

## What is broken for an agent

- `winterRisk` ignores `queenStatus`, active withdrawal and the actual winter
  loss probability, so a queenless colony with stores can read "low" risk
  while its population collapses. See F37-L1.
- There is no readout of the projected winter-loss fraction per colony
  (`winterLossFraction` is only used inside the day-365 roll), so the agent
  cannot compare its preparation to the roll it will face.

## Fix

- Include queen status and treatment/withdrawal in `deriveWinterRisk`, and
  publish `winterLossFraction` as an advisory projection in
  `get_apiary_quality` (F37-L1).
