# Stage 7 - Profit: does timing contracts to bloom pay?

Verdict: **NOT DEMONSTRATED**. No fixed-seed 365-day run was executed
("runtime not re-probed"); this is source-derived economics.

## What the source implies

- Offers are projected to the flowering band (0.5-0.7 GDD, stage 2), and
  delivery requires flowering overlap (stage 4), so timing to bloom is the
  intended edge.
- Settlement pays `fee * fulfilled * (1 - dock) * forage * coverage * risk`
  (`bees.ts` 1745-1749). With 8,000c/hive calibrated (6,500-9,000,
  `calibrated-livestock.ts` 385) and one colony, a delivery at forage 0.8 and
  coverage 1 pays about 6,400c before dock/risk; a booking pays 2,000c.
- Misalignment is punished: no overlap gives the 25% booking fee only.
- The deposit is charged at acceptance (25%), so a contract is cash-positive
  only on delivery.

## Why it is not demonstrated

- No deterministic apiary-focused 365-day driver was run; the published
  reference year is a scripted crop-and-layer run (`README.md` 3-5).
- Offer ids churn daily (F38-03) and acceptance moves hives for free (F38-02),
  so a measured edge could come from the free move rather than timing skill.
- Fallback contracts cannot deliver (F38-08), so a run mixing fallback offers
  would understate the timing payoff.
- Forage scale floors at 0.4, so even terrible bloom weather pays 40%.

Verdict: mechanics are live and directionally correct, but a reward for
timing is **not proven**. Runtime behavior: not re-probed.
