# Stage 5 - Fertility

Goal: ambient heat reaches the reproduction pass and lowers conception, through
`heatFertilityFactor` and `conceptionProbability`, before calves/litters are lost.

## What works

- `conceptionProbability` applies `heatFertilityFactor(tMaxC)` when `tMaxC` is supplied:
  onset 27 C, linear to a 0.5 floor at 38 C. It is called with a real `tMaxC` by the AI and
  natural-service paths in `tools/livestock/registry-livestock-husbandry.ts` (from
  `weatherForRunDay(...).tMaxC`) and by `livestock-genetics.ts#syncProtocolConception`
  (timed AI). `advanced-reproduction.ts#advanceReproductionNight` passes the AI day's
  `weatherForRunDay(...).tMaxC`, so the heat path is not dead.
- `livestock-breeding.ts#gestationLossProbability(herd, tMaxC, rhPct)` adds
  `thiConceptionPenalty` (THI excess over the humidity-matched danger threshold, capped
  0.15) to pregnancy loss, and `advanceHerdGestation` is called from the Night tick with
  the run's `tMaxC`/`rhPct`.
- Heat-stressed dams can therefore both fail to conceive and lose a pregnancy, and the
  AI/natural tools persist the failed service without silently keeping the herd bred.

## What is broken or missing

- **Three authorities disagree.** Service/AI conception uses `heatFertilityFactor`
  (onset 27 C, floor 0.5). Pregnancy loss uses `thiConceptionPenalty` (THI danger, zero
  below ~32 C). Timed AI multiplies `syncProtocolConception` by protocol efficacy
  (1.05/1.0/1.1) on top of the first curve. At 30 C / 50% RH a service is cut to ~0.86
  while gestation loss gets exactly 0; the same weather is priced three ways. See HL-03.
- The herd observation's heat warning starts at the THI danger band, not at the 27 C
  fertility onset, so the agent sees no fertility risk before it is already losing
  conception.
- `heatFertilityFactor` is not applied to embryo transfer, and `gestationLossProbability`
  is only reached through the natural-calving path (advanced-reproduction conception does
  not add a loss chance of its own; the recipient's gestation is advanced by the same
  herd path).

## Evidence

`src/farmbench/engine/livestock-ration.ts#conceptionProbability` (540-577),
`#heatFertilityFactor` (890-902),
`src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty` (348-359),
`#gestationLossProbability` (361-382), `#advanceHerdGestation` (241-346),
`src/farmbench/engine/advanced-reproduction.ts#advanceReproductionNight` (231-350),
`src/farmbench/engine/livestock-genetics.ts#syncProtocolConception` (890-930),
`src/farmbench/tools/livestock/registry-livestock-husbandry.ts` (420-560).
