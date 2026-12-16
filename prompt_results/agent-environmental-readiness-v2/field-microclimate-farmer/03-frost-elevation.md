# Stage 3 - Frost and elevation

## What works (source-verified)

- `fieldWeather` applies elevation as a bounded temperature offset
  (+-1.5 C at 0.01 C/m) and adds `frostPocketOffsetC` directly to `tMinC`.
- The agronomy pass derives `frostKillMinC` from the field weather with a
  frost floor clamped to `[-5.5, -0.5] C` from `-2.2 + frostExposureC` via
  `frostPocketOffsetForProfile` (`lat.md/weather.md#Field weather`), so a frost
  pocket really lowers the kill threshold.
- The kill gate reads that minimum (`evaluateCropKillGates`), and the
  protected-structure buffer adds to it.
- `tests/unit/microclimate-tails.test.ts` pins that a frost pocket is kept at
  settlement rather than replaced by a global floor (`lat.md/environmental-systems.md#Weather, physics and reachability`).

## Gaps for an agent

- The applied frost offset is not shown beside the profile value; the agent sees the profile and the forecast, not the field-adjusted minimum (Low).
- Elevation also scales precipitation (`1 - elevation*0.01`, clamped 0.5-1.5) but that coupling is undocumented in the profile readout (Low).

## Verdict

**Functional**: pockets and elevation really change night temperature and stand risk.
