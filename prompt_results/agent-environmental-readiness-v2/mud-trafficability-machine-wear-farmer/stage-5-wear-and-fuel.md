# Stage 5 — Wear and fuel

Question: does muddy or frozen work add real wear and fuel burn?

## Design intent

`lat.md/machinery-labor.md#Machinery wear` / `#Fuel and logistics` make condition and burn state-derived; `lat.md/crops.md#Crop development` notes GDD only while trafficable.

## What works (source-verified + runtime-probed)

- `src/farmbench/engine/machinery.ts#weatherWearMultiplier(context)` (`:152-175`) returns 2.5 for water fraction ≥ 0.85 (`MUD_WEAR_MULTIPLIER`, `:136`), 1.6 for frozen (`FROZEN_WEAR_MULTIPLIER`, `:138`) and ×1.5 when `trafficOverride` (`FORCED_WORK_WEAR_MULTIPLIER`, `:146`). `#applyMachineWear` (`:232-255`) multiplies `hours * wearFactor * 0.1` by it, caps at 5 points and calls `withRecomputedResale` (`:244`), stamping `mudWorkHours`/`weatherWearDeltaPct` when multiplier > 1 (`:246-253`).
- `#terrainFuelUplift` (`:178-197`) returns 0.15 muddy (`MUD_FUEL_UPLIFT`, `:142`), 0.05 frozen (`:144`) and +0.1 forced (`:148`).
- `createMachinerySystem` builds a per-order `workWeatherContext` from the field soil and weather (`machinery-system.ts:309-315`), computes `terrainUplift` and passes it to `machineFuelBurnL` (`:332-351`), and passes `weather` to `applyMachineWear` (`:382,395,416`). Both wear and fuel are real state mutations (condition/resale, tank draw, ledger at Night).
- **Runtime-probed:** `weatherWearMultiplier({waterFraction:0.9,temperatureC:12}) = 2.5`, frozen `= 1.6`, muddy+override `= 3.75`; `terrainFuelUplift(muddy) = 0.15`.

## What is broken / missing for an AI agent

- `src/farmbench/engine/machinery.ts#machineFuelBurnL` (`:1280-1304`) accepts only `calibrationUplift` and `terrainUplift`; there is **no weather-driven term inside it**. Callers that omit `terrainFuelUplift` (including direct helper users and some code paths) burn flat fuel in mud/frost. The prompt's cited symbol therefore contains no weather mechanic; the live weather term lives in `terrainFuelUplift` and `createMachinerySystem`.
- `applyMachineWear` accepts a `weather` context but not the season-level `COLD_WEAR_MULTIPLIER`; the system applies that separately by setting `wearFactor = 2` on freezing days (`machinery-system.ts:382`), so a direct caller sees only 1.6× frozen wear.

## How to fix

- Expose `machineFuelBurnLWithWeather(hours, rate, weather, calibrationUplift)` that folds `terrainFuelUplift` internally, and document `machineFuelBurnL` as the base helper.
- Publish `appliedWearMultiplier` and `appliedFuelUpliftPct` in the work-order result data so the agent can verify the surcharge.
