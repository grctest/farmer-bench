# Stage 2 — Shared input

**Current state: works for both pairs.**

Cattle+crop: `homeGrownRationComponents` (`src/farmbench/engine/livestock-ration.ts`) is auto-selected by `feedLivestock` when no lot id is passed; `forageCoverDays` uses per-species daily allowances (IE-5 FIXED). Bees+crop: `pollinationForageWeather` (`src/farmbench/engine/agronomy.ts`) and `forageWeatherFactor` (`src/farmbench/engine/bees.ts:535`) replace the binary rain switch, with 15 sensitive crops.

**Now fixed (IE-16).** Agronomy passes `activePollinationContractColonyIds(...)` to `effectiveHives` (`src/farmbench/engine/agronomy.ts:546-551`), so a colony sold into a pollination contract is reserved from the owner's yield — the v3 double-count is gone. Source-verified, runtime not re-probed.
