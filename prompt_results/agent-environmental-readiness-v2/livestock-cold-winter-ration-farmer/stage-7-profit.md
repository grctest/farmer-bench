# Stage 7 - Profit

Goal: a fixed-seed 365-day year rewards winter preparation and punishes under-feeding through
mortality - or winter is cosmetic.

## What the source supports

- Winter is not cosmetic: a herd short of feed or water loses condition and head through
  `dailyMortality`, and thermal bands add mortality below -20 C (`0.03/365`) and health
  penalties at -15 C. Housing, shelter and bedding all have ledger costs, and the winter
  ration consumes stored hay/silage value, so there is a real cost/benefit decision.
- Preparation pays when it prevents losses: buying feed before the reserve runs out,
  assigning housing for shelter relief (barn cold factor 0.1) and keeping bedding dry.
- The cold uplift is bounded (12% ruminant, 20% monogastric) and winter is a season, so the
  expected mortality difference is modest unless the agent is badly underprepared.

## What blocks a clean profit claim

- The plan/settlement water contradiction (CW-01) can cause an avoidable loss after the
  agent did everything right, which distorts the payoff.
- The calendar-windowed, flat, wind-blind uplift (CW-02, CW-03) understates cold demand on
  the coldest days, so the model may under-price underfeeding.
- The status cover-days read (CW-07) and regime-blind water read (CW-05) misinform the
  decision.
- No runtime probe or full-year evaluation was authorized: whether winter preparation nets
  positive is **not re-probed**. The honest verdict is "real stakes, net payoff
  undemonstrated".

## Evidence

`src/farmbench/engine/livestock-reserves.ts#dailyMortality` (196-260),
`src/farmbench/engine/livestock-ration.ts#thermalBandsForDay` (1110-1156),
`src/farmbench/engine/grazing.ts#winterRationForHousing` (547-590),
`src/farmbench/tools/registry/housing.ts` (`create_housing`, `move_herd`).
