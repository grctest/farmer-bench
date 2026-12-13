# Stage 7 - Profit: does coordinating pay?

Verdict: **NOT DEMONSTRATED**. No fixed-seed 365-day run was executed
("runtime not re-probed"); this is source-derived economics.

## What the source implies

- Coordination avoids up to 5 health points per drift day and the 25% fee dock
  on the pollination settlement (`bees.ts` 1226-1255, 1745-1749). Health feeds
  colony value (`bees.ts` 1543-1549) and honey gain (`updateColony`,
  428-457), so the payoff compounds.
- Careless bloom spray costs the crop 12% of yield (`beeHazardYieldFactor`
  0.88, `crop-quality.ts` 2044) and docks the beekeeper neighbour 12 points
  per complaint (`community.ts` 650-678), while the colony loses health only on
  a 10% roll (`bees.ts` 1226-1243).
- The agent cannot unlock a legal spray by coordinating (F36-03), so
  coordination is a consequence reducer, not an action that opens windows.

## Why it is not demonstrated

- No deterministic apiary-focused 365-day driver was run; the published
  reference year is a scripted crop-and-layer run (`README.md` 3-5).
- The drift damage is probabilistic and small per day, and the notice is
  field-wide, so a measured profit difference would need many replicates to
  separate coordination from noise.
- The bee-hazard factor is a flat crop-side boolean (F36-02), so the "bee"
  half of the economics is only the separate drift health loss.

Verdict: mechanics are live and directionally correct, but a reward for
coordination is **not proven**. Runtime behavior: not re-probed.
