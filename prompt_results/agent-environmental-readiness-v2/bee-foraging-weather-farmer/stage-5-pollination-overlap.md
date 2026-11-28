# Stage 5 — Pollination overlap (bee foraging weather)

## Intent

`lat.md/precision-agronomy.md` intends `pollinationForageWeather` to reduce pollination efficacy on active contracts.

## Verified implementation

- The **live** path is `agronomy-field-weather.ts#canonicalPollinationFactor` (`:8-28`), which combines `bees.ts#forageWeatherFactor` and `pollinationFactor`; called from `agronomy.ts:901` and `crop-completion.ts:2127`. `source-verified`.
- `pollinationFactor` (`bees.ts:574-599`) multiplies coverage by clamped `forageWeather`, so bad weather cuts realized service. `source-verified`.

## Verdict

**Partial.** The prompt-cited `pollinationForageWeather` (`agronomy.ts:195-209`) is **dead**: its only live-looking caller is in the stale duplicate `agronomy.ts.new:737`. Finding **F1** (MEDIUM) — the mechanic works, but the documented helper name is a dead end for code readers/agents following the symbol.

## Fix

Re-export `pollinationForageWeather` as an alias of `forageWeatherFactor` (or delete it) and remove `agronomy.ts.new`; update `lat.md/weather.md` if the name is cited there.
