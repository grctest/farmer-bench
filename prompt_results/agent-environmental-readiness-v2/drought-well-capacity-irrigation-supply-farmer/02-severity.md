# Stage 2 - Severity

Stage question: does `droughtSeverityForState` derive severity from active event state, not a caller label?

## What works

- Severity is state-derived: it is 0 unless a `drought` event is active, and otherwise the active event's magnitude clamped to 0..1 (`src/farmbench/engine/water-rights.ts:310-319`). No tool argument can set it; `droughtSeverity` is even listed among the caller override keys refused at outlets (`WATER_OUTLET_OVERRIDE_KEYS`, `src/farmbench/engine/water-rights.ts:327-360`).
- The drought event comes from the catalog (`src/farmbench/catalog/data/events/events.json`, drought annual probability 0.12, 28 ticks) and is rolled from the seed (`src/farmbench/engine/events.ts:781-815`), so severity is reproducible for a fixed seed.

## What is broken or missing for an AI agent

- **The seeded climate regime is ignored.** A crop year draws a climate regime from the weather stream, including `drought` with a catalog share of 0.12 (`src/farmbench/engine/weather.ts:974-1030`, `src/farmbench/catalog/data/climate/regimes.json`), and the weather applies its dry/hot modifiers (`src/farmbench/engine/weather.ts:1355-1390`). `droughtSeverityForState` returns 0 for a drought-regime year with no `drought` event, so well capacity is not discounted, feasibility is not tightened, the `buy_water_right` drought outage does not trigger, drought outlets are not docked, and the water budget reports severity 0 - while the apiary, forage, general drought helper and foundation climate read all treat the same regime as drought (`src/farmbench/engine/bees.ts:1131`; `src/farmbench/engine/forage.ts:848`; `src/farmbench/engine/events.ts:473-481`; `src/farmbench/tools/registry/foundation.ts:674`). With a 12% regime band and a 10-12% event rate, most dry years never touch water supply.
- **The agent cannot tell which authority is in force.** `get_climate` reports the regime and the water rows report event severity, with no cross-reference; a drought-regime year shows `droughtSeverity: 0` on the water readout.

## Verdict

Severity is genuinely state-derived and not caller-settable, but it reads only one of the two persisted drought authorities, so the seeded regime drought is not a water-supply constraint.
