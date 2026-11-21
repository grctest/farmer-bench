# Stage 5: Mortality - daily triggers and top-up aversion

## Intended behavior

Apply daily shortage mortality and its triggers (feed, water, condition, thermal,
crowding, disease, age) and let top-ups avert it. The design points at
`dailyMortality` (`lat.md/nutrient-herd-detail.md#Reserves and mortality`),
`mortalityCheck`, and `updateLivestock` (`lat.md/livestock.md#Herds`), with freeze fed
into the tick through `waterFreezeFraction`.

## What works now (seed 1)

- Mortality is real, fast, and punishing. A 60-head layer herd with zero feed/water and
  no intervention fell 60 -> 26 (day 4) -> 10 (day 7) -> 0 (day 10); health 100 -> 46 ->
  0 and condition 5 -> 2.34 -> 1 along the way. The same herd with 500 kg feed + 4000 L
  water retained 56 head and condition 5 over the same window. Top-ups genuinely avert
  the collapse.
- The live mechanic is in `updateLivestock`: `starved` uses physical reserve vs need,
  `shortfallMortalityRate = (1-feedSufficiency)*0.02 + (1-waterSufficiency)*0.035`
  (`livestock.ts:226-237`), plus health loss (line 247-249). This is applied by the tick's
  `mortalityRate` sum (thermal, disease, mastitis, condition<3, grazing, overstock,
  cohort baseline, husbandry discipline) at `livestock-tick.ts:699-700, 770-783`.
- Deaths are recorded as herd death movements when a care ledger or realism ruleset is
  present (`livestock-tick.ts:979-992`).
- `feedHazard`/`feedHazardLotNotice` raise named notices on hazardous active lots
  (`livestock-depth.ts:82-130`, `livestock-tick.ts:660-687`), so a poisoned feed path is
  not silent.

## What is broken or missing now

- **F-03 (Medium): the design-cited `dailyMortality` is dead code.** Its only caller is
  `mortalityCheck` in `src/farmbench/engine/livestock.ts:141-150`, which
  `src/farmbench/engine/livestock-tick.ts:2-5` explicitly labels a "superseded stub"
  ("the live tick uses updateLivestock"). The live shortage mortality is the inline
  duplicate in `updateLivestock` (livestock.ts:228-232), which reproduces only the
  feed/water terms; the condition, thermal, crowding, disease and age terms modelled in
  `dailyMortality` (livestock-reserves.ts:200-226) are implemented separately as tick
  penalty rates, with no single `rate`/`causes`/`headLost` result the agent can query.
  An agent or test calling `dailyMortality` to project risk gets numbers that are not
  what the simulation executes, so `lat.md/nutrient-herd-detail.md#Reserves and mortality`
  overstates that function's role.
- No pre-mortality alert in `buildObservation` (F-05): in the neglect run the agent
  received no reserve/freeze/condition warning from the primary observation before the
  herd was half dead by day 4.
- The two mortality paths can drift: any calibration change to `dailyMortality` will not
  affect live outcomes, and vice versa.

## Exact fixes

1. Route the live tick through `dailyMortality`: in `updateLivestock` (livestock.ts:228-233)
   replace the inline `shortfallMortalityRate` with a call to `dailyMortality` passing
   `head, conditionScore, healthPct, feedSufficiency, waterSufficiency, thermalStress,
   overcrowding, diseaseSeverity, ageClass`, and use `result.headLost`. Then delete or
   clearly deprecate `updateLivestockExtended`/`mortalityCheck` and remove the "superseded
   stub" note, keeping timing bit-identical for baseline runs.
2. If preserving the split is preferred, correct `lat.md/nutrient-herd-detail.md#Reserves
   and mortality` and add a code comment stating `dailyMortality` is a reference helper
   only; add a test asserting the inline live rate matches `dailyMortality` for the same
   sufficiency inputs so the two cannot silently diverge.
3. Add the reserve/freeze/condition alert from F-05 so mortality is preceded by a
   queryable early warning in `buildObservation`.
