# Stage 7 - Profit

Goal: a fixed-seed 365-day year rewards heat mitigation and punishes unmitigated heat
through lost gains, milk and calves - or cooling is cosmetic.

## What the source supports

- Heat is not cosmetic: the yield/gain multiplier can fall to 0.7 at 38 C, realized loss is
  booked in cents every Night, mortality rises with `1/thermalFactor`, and conception and
  gestation loss move with heat. Mitigation is priced (shelter 8,000-60,000 cents once,
  airflow 4,000 once) and measurably reduces the penalty for sheltered species.
- The economic decision is real: pay once for shelter and recover a share of the heat
  loss for the rest of the year, or accept the loss. A dairy herd with a 0.5 heat relief
  factor and high per-head value has the clearest payback; a small sheep flock less so.

## What blocks a clean profit claim

- The double heat count for unmanaged layer flocks over-penalizes exactly the flock that
  has no mitigation, biasing the comparison in favour of buying management (HL-01).
- Feed demand does not fall with intake, so the model charges hot herds for feed they
  would not eat (HL-02).
- Conception heat loss is inconsistent across paths, so calf/litter economics are not one
  curve (HL-03).
- The hardcoded-seed heat alerts can misfire, so the agent may prepare on the wrong day
  (HL-05).
- No runtime probe or full-year evaluation was authorized: whether mitigation nets
  positive over a season is **not re-probed**. The honest verdict is "real loss and real
  cost, net payoff undemonstrated".

## Evidence

`src/farmbench/engine/livestock-tick.ts` (836-911),
`src/farmbench/engine/livestock-ration.ts#heatFactorForHerd` (1011-1048),
`src/farmbench/tools/livestock/registry-livestock-followups.ts#shelterFollowup`
(990-1035), `src/farmbench/tools/livestock/registry-livestock-husbandry.ts`
(1225-1280).
