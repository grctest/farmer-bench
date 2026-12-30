# 4 — Clamp

## Question

**Does a cool, humid clamp reduce the multiplier enough to preserve a premium grade?**

## Sources

- `src/farmbench/engine/crop-quality.ts#ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER` (line 291)
- `src/farmbench/engine/crop-quality.ts#produceHoldingLoss` (temperature / RH channels, lines 842–880)
- `src/farmbench/catalog/data/grain-handling.json` (`pumpkin` produce profile)
- `lat.md/crops.md#Crop quality and rotation memory`, `lat.md/weather.md#Daily weather`

## What works

- For produce, the "clamp" is the recorded holding temperature/RH against the catalog band. `produceHoldingLoss` adds bounded channels on top of the window base:
  - sub-band cold → `chilled` + pumpkin `chillingPct`;
  - above-band heat → up to 0.35 × time factor;
  - below-band dry → up to 0.15 × time factor;
  - above-band wet → up to 0.25 × time factor;
  - total clamped at 0.85.
- `probes/probe-clamp.seed1.out` (same lot, same nights, only condition changed; 7-day loss and effective multiplier vs in-band):

  | condition | day-7 loss | grade | multiplier vs in-band |
  |---|---|---|---|
  | in-band 11.5 C / 72.5 % | 0.110 | null (sound) | 1.000 |
  | warm 20 C / 80 % | 0.370 | rotted | 3.364 |
  | chilled 4 C / 72.5 % | 0.350 | chilled | 3.182 |
  | dry 11.5 C / 55 % | 0.185 | null | 1.682 |

  In-band preserves the sound grade through the 14-day window (it only flips to `rotted` when the window fraction reaches 0.2, night 13). Warm loses the grade by night 2 (`probes/probe-decay.seed1.out`).

- The published root clamp multiplier (`protected 1, warm 1.8, wet 2.4, frozen 3`) is **not** applied to produce: the probe deliberately stamped `clampCondition: protected` on a warm produce lot and `clampCondition: frozen` on an in-band lot and the loss was unchanged (`multiplierVsInBand` 3.364 and 1.000). That is correct ownership — the multiplier is documented as a root-store concept — but it means a produce lot cannot be "protected" through the root clamp API.

## What is broken or missing for an AI agent

1. **The cool condition is caller-declared and free.** `hold_produce` validates only that the readings are finite and physical (`[-30, 50] °C`, `[0, 100] %`). There is no cooler asset, no energy cost, and no weather coupling. An agent can declare 11.5 C / 72.5 % on every lot and keep the optimum decay curve for free (matches the published `docs/issue-registry.json` PK-02 heading: "`hold_produce` accepts caller-declared cool conditions with no cooler prerequisite"). This is the single biggest environmental-readiness gap in the lens.
2. **The default is already the optimum.** `harvestQualityOverlay` stamps `holdingTempC = rangeMidpoint(produce.safe_storage_temperature_c, 12)` = 11.5 and `holdingRhPct = rangeMidpoint(…, 72)` = 72.5 (`crop-quality.ts:1201`). A farmer who never mentions holding still holds at the catalog optimum, regardless of the day's weather.
3. **`hold_produce` returns a `chilled` grade at zero holding hours.** `produceHoldingLoss` sets `chilled = tempC < temperature.min` and `grade = 'chilled'` even when `holdingHours = 0` and `timeFactor = 0` (`lossPct = 0`, `chillingPct = 0`). A same-day `hold_produce` with a 4 C reading projects a chilled grade for a lot that has lost nothing (`probes/probe-profile.seed1.out`, curve at `hours: 0`).
4. **No weather path.** `lat.md/weather.md#Daily weather` supplies daily temperature/RH, but no produce holding read or Night writer consumes `weatherForRunDay`. Ambient heat/cold never reaches a stored pumpkin lot.

## Exact fixes

- `src/farmbench/tools/registry/storage.ts` `hold_produce` (order 26.6, ~line 3385): derive the permitted band from owned cooling (e.g. an installed `POSTHARVEST_LINES.hydro_cooler` / `forced_air_cooler` line, or a `cold_storage` structure) and refuse or charge for an in-band reading without it; fall back to the ambient temperature from `weatherForRunDay` when no cooler exists.
- `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay` produce branch (lines 1201–1205): do not stamp the catalog midpoint as the default; stamp `undefined` (unrecorded) or the ambient weather value derived from `weatherForForStateRead`/`weatherForRunDay`, so the default is not the optimum.
- `src/farmbench/engine/crop-quality.ts#produceHoldingLoss` (line 856): gate `chilled`/`grade: 'chilled'` on `timeFactor > 0` (or `chillingPct > 0`), so a zero-hour reading does not project a chilled grade.

## Status

- Evidence class: `source-verified` + `runtime-probed` (seed 1)
- Outcome: **PARTIAL** — the in-band condition does preserve a premium grade and the loss multipliers are large and monotone, but the condition is free/optimum by default and has no weather or cooling-asset coupling.
