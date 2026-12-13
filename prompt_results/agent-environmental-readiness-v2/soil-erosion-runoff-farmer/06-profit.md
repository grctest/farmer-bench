# Stage 6 - Profit

Does a fixed-seed 365-day year make erosion and runoff costly, or is the
externality cosmetic?

## Evidence

- `committed-artifact`: the published scripted-year reference is unprofitable
  on seeds 1-3 (`README.md`; `docs/reference/scripted-year-baseline.json`).
- `source-verified`: erosion is not cosmetic - it debits soil N/P/K/OM, drags
  yield through `soilMemoryYieldFactor`, lowers the soil-quality NAV bucket,
  and drives recurring neighbour complaints with standing debits that raise
  local terms (the standing band feeds `communityTermsMultiplier`,
  `src/farmbench/engine/community.ts:150-153`).
- `source-verified`: the cost is asymmetric and partly avoidable - strip/no-till
  clear the complaint threshold while conventional/reduced cannot, and paid
  mitigation is a sunk cost that does not fix the cause.
- `not re-probed`: no seed was run, so there is no measured profit delta
  between conventional, strip-till and no-till policies.

## Verdict

Inconclusive, leaning "externality is costly". The mechanism prices loss and
standing, so conservation should pay, but the reference year is unprofitable
and the complaint calibration makes the penalty near-constant rather than
responsive. The agent's rational move is no-till plus ignoring complaints,
which is not the intended "watch, prevent, respond" loop.
