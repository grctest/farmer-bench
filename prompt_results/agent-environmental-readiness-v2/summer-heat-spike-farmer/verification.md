# Verification

## Method

- Source-only audit of `/workspace/farmer-bench` at the current checkout. No game run, no
  dispatcher probe, no live model provider, no test suite and no full check chain.
- Design intent read from `lat.md/weather.md`, `lat.md/crops.md`,
  `lat.md/community-welfare.md` and `README.md`.
- Every finding is traced to a file and symbol. Runtime behavior is **not re-probed**.

## Checks performed

| Check | Result |
|---|---|
| Spike is seeded and deterministic | Yes: `bernoulli(seed, 'weather', day, 'heat-spike', 0)` |
| Spike restricted to summer months | Yes: months 6-8 |
| Spike changes tMax and tMin | Yes: +5-9 C max, 0.4x min |
| Spike applied exactly once | Yes: one of two mutually exclusive regime branches |
| Spike reaches crop tMax | Yes: `weatherForField` -> `localWeather.tMaxC` |
| Spike changes flowering heat factor | Yes: `floweringHeatYieldFactor` in the kill gate |
| Spike reaches livestock heat | Yes: `weatherForRunDay` -> `runWx` -> thermal bands |
| Spike reaches worker injury | Yes: `weatherForStateRead` -> `heatInjuryFactor` -> injury rate |
| Worker heat alert/mitigation exists | No (SHS-04) |
| Probability/band published | Yes, in two observation paths, from duplicated literals |
| Night uplift published | No (SHS-07) |
| Spike toggle / paired lens exists | No (SHS-03) |
| Spike coordinated with regime/dome | No (SHS-02) |
| Spike reaches value/NAV | Yes through crop yield, herd value and labour injury |

## Not verified

- Exact yield, herd-health and injury deltas on a spike day.
- Whether a given seed actually draws a spike in June-August.
- Any end-to-end claim about the heat-spike path in a live season.
