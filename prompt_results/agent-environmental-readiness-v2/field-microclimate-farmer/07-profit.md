# Stage 7 — Profit

Does a fixed-seed 365-day year make per-field microclimate consequential, or is it cosmetic?

## Assessment

**Consequential but not fully.** With a fixed seed and the shipped scenario, fields receive catalog microclimate profiles (`src/farmbench/engine/scenario.ts:717` via `microclimateForIdentity`). Those profiles change:

- **Crop growth and stand risk** through `fieldWeather` (elevation/pocket on temperature and rain) and the frost floor in `settleFieldWeatherAndSoil` (`agronomy-field-weather.ts:146`).
- **Hail damage** through swath geometry plus the risk multiplier in agronomy (`agronomy.ts:1688-1722`).
- **Harvest moisture / price dock** through the drydown override at completion (`crop-completion-harvest.ts:515`).

Those are real state mutations that reach yield and realized value, so identical regional weather does *not* produce identical field results.

## Where the edge leaks away

- The **frost harvest gate** is regional (`registry-work-order-harvest.ts:535`, `:876`), so the most visible frost decision ignores the pocket.
- The **grid thermal/hail profile coupling** is off unless `microclimateGridCouplingEnabled` is set (`grid-tick.ts:1240`, `run-config.ts:360`), so cell-level quality does not differentiate fields by profile in the default configuration.
- The **outlook tool's zero-rate bug** (`quotes.ts:1110-1113`) can make a dry field look like it has no drydown, distorting the harvest-timing decision the agent would use to time the sale.

Net: microclimate pays through the agronomy and harvest-moisture paths, but the agent's decision support is inconsistent, so a profit-maximizing policy cannot fully trust the exposed numbers.

## Evidence

- `src/farmbench/engine/scenario.ts:717`
- `src/farmbench/engine/agronomy.ts:1688`
- `src/farmbench/engine/crop-completion-harvest.ts:515`
- `src/farmbench/tools/registry-work-order-harvest.ts:535`
- `src/farmbench/engine/spatial/grid-tick.ts:1240`
- `src/farmbench/tools/registry/quotes.ts:1110`
