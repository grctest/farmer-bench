# Stage 4 — Harvest-grade gate

See [README.md](README.md). This stage asks whether frost before harvest downgrades grade and price through a real gate at settlement.

## What works

- `weather.ts#frostHarvestGate` (`:1082-1128`) returns `gated`/`requiresOverride`/`qualityRisk` and warnings; it is called at `src/farmbench/tools/registry-work-order-harvest.ts:228-234`, returning `FROST_RISK` with `qualityRisk` when no override is given. The fallback schema exposes `forecastMinC` and `frostOverride`.
- Settlement applies the risk: `src/farmbench/engine/crop-completion.ts:1013-1032` grades winter_wheat/barley (Fusarium) and potato (blight) through timing adjustments; the generic settlement haircut uses `1 - qualityRisk` and flows into the graded lot and `market-sale-paths.ts#qualityAdjustedPriceCents`. [[lat.md/crops#Yield and harvest]]
- `frostDamagePct` accumulated during the season (`agronomy.ts:1174-1176`) lowers `cumulativeQuality`, so prior frost also reaches grade/bushels even without an override.

## What is broken / missing for an agent

1. **Protection is ignored at the harvest gate.** `frostHarvestGate` accepts `protectedBufferC` (`weather.ts:1082`), but the tool call at `registry-work-order-harvest.ts:228-234` passes only `cropId`, `forecastMinC`, `override`. A greenhouse/armed night protects the plant ([stage-3](stage-3-stand-kill.md)) but not the harvest grade — inconsistent defenses.
2. Default forecast is realized same-day low (`registry-work-order-harvest.ts:219-227`), not a forecast.
3. `qualityRisk` is a flat haircut; there is no state-derived link to the season's `frostDamagePct`, so a frost-free year with a cold forecast day can still be downgraded while a damaged year cannot be de-risked by prior arming.

## How to fix

- Pass `frostBufferC(field)` plus a guard credit into `frostHarvestGate` at `registry-work-order-harvest.ts:228`, and publish `protectedBufferC`/`effectiveForecastMinC` in the `FROST_RISK` result so the agent sees why the gate fired.
- Add a settled-value test comparing protected vs unprotected overrides on the same forecast night.
