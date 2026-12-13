# Verification

## Method

- Source-only audit of `/workspace/farmer-bench` at the current checkout. No game run, no
  dispatcher probe, no live model provider, no test suite and no `lat check` chain.
- Design intent read from `lat.md/crops.md`, `lat.md/weather.md`,
  `lat.md/enterprise-economics.md` and `lat.md/scoring.md` plus `README.md`.
- Every finding was traced to the named file and symbol. Runtime behavior is marked
  **not re-probed**.

## Checks performed

| Check | Result |
|---|---|
| `transplantWeatherFactor` derives from seeded weather, not caller input | Yes; caller `forecastMinC` is ignored by the frost gate |
| Factor reads the run's persisted climate regime/catalog | No (TCE-01) |
| Night temperature / projected factor visible before hand-off | No (TCE-02) |
| Batch consumed exactly once | Yes via list removal; indirect duplicate guard only (TCE-06) |
| Population set from persisted factor | Yes: `transplantHealthPct` -> `populationFactor` on both paths |
| Chill-reduced population reaches yield | Yes: `yieldPotential` |
| Chill-reduced population reaches grade | No: grade is quality/moisture driven; population does not enter daily quality |
| Establishment bonus reaches yield on whole-field path | Yes: `(1 + establishmentBonus)` |
| Establishment bonus reaches yield on zoned path | At 1/100 scale, capped seed quality (TCE-03) |
| Credit reaches NAV | Yes via inventory/growing-crop valuation in `computeNav` |
| Cold vs warm counterfactual exists | No (TCE-07) |
| Batch value carried in NAV | No (TCE-07) |
| Restoration after abandoned planting | Yes: `restoreTransplantBatchAfterAbandonedPlanting` |

## Not verified

- Exact bushel/cash delta of a cold versus warm hand-off night (would need two controlled
  runs).
- Whether the zoned `/100` mismatch changes a real season's grade (depends on seed quality
  and market day).
- Any runtime claim about `plant_transplants` end to end.
