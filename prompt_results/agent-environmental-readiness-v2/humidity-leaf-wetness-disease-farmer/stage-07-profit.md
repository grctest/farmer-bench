# Stage 7 - Profit

Does a fixed-seed 365-day year reward wetness-aware disease control and
punish neglect through yield, or is the pressure cosmetic?

## What works

- Infection pressure changes the settled disease factor
  (`src/farmbench/engine/agronomy.ts:1669`: `(1 + 0.5*infectionPressure)`),
  profile selection (`:1610-1613`) and harvest DON/grade for wheat/barley
  (`src/farmbench/engine/crop-completion-harvest.ts:948-979`). That is a real
  yield/quality consequence, not an advisory.
- Fungicide timing at heading changes the factor
  (`crop-completion-harvest.ts:939-971`), so spending on sprays can pay.

## What is broken or missing

- No seeded P&L counterfactual was run (no dispatcher probe authorised), so the
  size of the reward for wetness-aware control is **unverified**.
- Because rain and dew are combined by `max` (stage 3), the pressure the agent
  sees is systematically low on mixed rain/dew days, weakening the signal it is
  supposed to learn from.
- The prompt's remaining caveat "pressure is still derived post-settlement and
  the profit lens is a fixed proxy" is now narrower than stated: pressure is
  computed inside the agronomy settlement before `fieldPestQuality`
  (`agronomy.ts:1546-1674`). The fixed-proxy part still stands.

## Fix

- Fix the wetness accumulation, then run a seeded treated-vs-neglected
  comparison and publish the yield/NAV delta in
  `lat.md/environmental-systems.md#Environmental readiness integration`.
