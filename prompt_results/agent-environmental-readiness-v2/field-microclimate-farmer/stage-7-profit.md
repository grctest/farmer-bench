# Stage 7 - Profit

Goal: a fixed-seed 365-day year makes per-field microclimate consequential - identical
regional weather, different field results - or the whole lens is cosmetic.

## What the source supports

- Microclimate is not cosmetic at field level: elevation/frost pocket shift the
  temperature series that drives stand quality and kill gates; the hail multiplier scales
  loss in-band; the drydown rate changes harvest moisture, drying discount and shatter.
- The differences are bounded. Frost pocket is capped at 3 C and elevation contributes at
  most 1.5 C; hail multiplier is clamped to 0..3 (the tick only uses the profile value);
  drydown is 0..10 points/day and only overrides when positive. A `low-frost-pocket` field
  is meaningfully colder; a `benchmark-loam` field is neutral.
- Sequencing has economic value when there are at least two fields with different
  profiles: cut the frost pocket last or harvest it at higher moisture, and expect the
  hail-exposed knoll to lose more under a storm.
- The reference baseline is documented as unprofitable for the scripted driver
  (`README.md`: seeds 1-3 at -23,045,970 / -27,508,202 / -16,597,981 cents). That is a
  whole-farm baseline, not a microclimate counterfactual; this audit makes no claim that
  microclimate choices turn the year profitable.

## What blocks the profit claim

- The opening scenario has one field (`scenario.ts#buildStartingState`), so differential
  microclimate requires acquiring a second field; new fields start neutral (FMC-02).
- Several decision paths ignore the profile (FMC-01, FMC-03, FMC-04), so the agent's
  information and the settlement it receives can disagree.
- No runtime probe or full-year evaluation was authorized, so whether the bounded edge
  pays for the extra management is **not re-probed**. The honest verdict is "bounded real
  value, profitability unproven".

## Why it still matters for an agent

An agent that reads `get_field_microclimate` and `get_field_harvest_outlook` can rank
fields by frost risk, hail exposure and moisture and choose a harvest order and profile
settings deliberately. The tools exist, are bounded, and mutate/publish real state. The
main risk is trusting a frost gate that is not field-specific.

## Evidence

`src/farmbench/engine/weather.ts#MICROCLIMATE_CATALOG` (722-768),
`src/farmbench/engine/weather.ts#frostPocketOffsetForProfile` (772-787),
`src/farmbench/engine/agronomy.ts` hail branch (1720-1755),
`src/farmbench/engine/crop-completion-harvest.ts` (516-535),
`README.md` reference baseline; `docs/reference/scripted-year-baseline.json`
(committed artifact, not re-verified here).
