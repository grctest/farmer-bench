# Stage 4 — Weather and thermal

**Verdict: Mostly functional.** Heat/cold intake and welfare effects are live with observation warnings. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `heatIntakeFactor` consumes tMax/humidity/airflow/density/water | `src/farmbench/engine/livestock-ration.ts:795-845` | source-verified |
| Thermal bands with humid uplift | `livestock-ration.ts:905-946` | source-verified |
| Intake → milk via `milkResponseToFeedKg` | `src/farmbench/engine/livestock-breeding.ts:186-207` | source-verified |
| Cooling intervention mutates persisted state | shelter/ventilation seams `livestock-ration.ts:861-1004` | source-verified |

## Full trace

- **Public tool / exact schema.** Weather from `dailyWeather(seed, day)`, not caller label; cooling/shelter persisted.
- **Handler / engine mutation.** Hot conditions lower intake → lower milk response and health; cold/wet raises maintenance demand (`assessColdWetNewborn`).
- **Night caller.** `advanceHerdForTick` applies bands.
- **State + invariants.** Herd health/condition/milk state bounded.
- **Observation / alert.** `buildObservation`/`observe-alerts.ts` publish heat warnings with enabling tools.
- **Ledger / NAV.** Yield change flows to milk value at settlement.
- **Exact source symbols.** `heatIntakeFactor` `livestock-ration.ts:800`; `milkResponseToFeedKg` `livestock-breeding.ts:187`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- "Cooling or shade intervention changes persisted state on next tick" — shelter relief factors are applied at tick (`:861-889`), pass.
- No literal 22 kg intake reduction target beyond the multiplier curve — figure-level only.
