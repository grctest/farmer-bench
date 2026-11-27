# Stage 6 — Planning response

**Question:** does the agent's crop and planting choice change with the regime and show up in yield?

## Source-verified decision inputs

- `get_climate` returns the catalog definition (multiplier/delta/season shift) and bounded history (`advanced-systems.ts:1801-1819`); `get_observation` publishes the regime-adjusted `weather.tMaxC/precipMm` and the season label `meteorologicalSeason` (`observe-views.ts:1450-1478`).
- `get_field_status` and `get_fields` expose per-field GDD, crop stage, soil water and weather outlook (`observe-views.ts:1606-1735,1910-1997`), which is what an agent would use to adjust planting dates.

## What is actually wired to yield

- Regime temperature/precip shifts reach crop growth through `weatherForRunDay` → local field weather → `quarterlyCropGdd` with `growingSeasonShiftDays` (`agronomy.ts:880-890`), and through crop water/yield factors (`lat.md/weather#Climate regimes`, `lat.md/crops`).
- There is **no tool that recommends a crop or planting date from the regime**. The only regime-aware advisory found is `get_extreme_outlook` for heat-dome; `foundation.ts:495` uses `state.climate?.regime?.kind === 'drought'` for a status hint, not a crop plan. The agent must interpret the definition itself and use generic `plant_field` / `record_crop_plan` tools.
- `climateRegimeSequence` — the natural helper for forward planning — is dead code (stage 3), so there is no callable "next three years" outlook.

## Gaps / broken

- The `growing_season_shift_days` effect is split: applied on the agronomy quarterly GDD path but skipped by `phenology.ts#advanceStandDay:539`. An agent timing planting from stand GDD may not see the regime shift reflected.

**Verdict:** weak — regime data is available and physically consequential, but no planning tool translates it into a crop/date decision. **Runtime-probed: none.**
