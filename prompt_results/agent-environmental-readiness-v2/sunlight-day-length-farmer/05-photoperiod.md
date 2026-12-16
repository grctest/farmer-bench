# Stage 5 - Photoperiod

## What works (source-verified)

- `src/farmbench/engine/phenology.ts#photoperiodFactor(dayLength, critical, sensitivity)`
  returns `clamp(dayLength / critical, 0, 1 + sensitivity)`, so long days accelerate up to a bounded ceiling and short days slow to zero.
- `src/farmbench/engine/agronomy.ts#photoperiodResponseClassForStand` classifies a stand and `SOLAR_GDD_SENSITIVITY_BY_RESPONSE_CLASS` sets the solar sensitivity; the long-day class gets the day-length gate with `WINTER_WHEAT_CRITICAL_DAY_HOURS` and `WINTER_WHEAT_PHOTOPERIOD_SENSITIVITY` (quarterlyCropGdd lines 1214-1226).
- `allowCeiling` is true only when a solar input exists, so the photoperiod ceiling is tied to real radiation.
- `lat.md/crops.md` records winter wheat as the only light-sensitive (long-day) crop and that a day-neutral counterfactual is light-blind.

## Gaps for an agent

- No tool publishes the stand's response class, critical day length or current photoperiod factor; the agent learns of photoperiod effects only through stage stalls (Medium).
- Because only one crop is light-sensitive and it cannot mature in-year (stage 4), photoperiod has no observable payoff in a 365-day run on the default seed (Critical, shared with stage 4).

## Verdict

**Functional as coded**, but effectively inert in the scored horizon.
