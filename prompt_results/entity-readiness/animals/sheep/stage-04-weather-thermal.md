# Stage 4 — Weather and thermal conditions

**Verdict: Mostly functional.** Heat/humidity reach intake and mortality; strike risk is husbandry-scored. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `heatIntakeFactor` consumes tMax, humidity, airflow, density, water | `src/farmbench/engine/livestock-ration.ts:795-845` | source-verified |
| Thermal bands (35°C mortality, 32°C health, humid uplift) | `livestock-ration.ts:905-946` | source-verified |
| Standing shelter relief applied at tick | `livestock-ration.ts:861-889`; `livestock-tick.ts` (`mitigateThermalLoad`) | source-verified |
| `shearReliefActive` strike/drift relief | `src/farmbench/engine/livestock-husbandry.ts:1616`, `:224`, `:411`, `:436` | source-verified |
| Weather is required input at tick (no mild silent default) | `livestock-ration.ts:912-914` | source-verified |

## Full trace

- **Public tool / exact schema.** Weather is not caller-supplied at the tick; `runTick` supplies the day's weather from `dailyWeather`. Shelter/relief are persisted seams.
- **Registration / availability.** Persisted shelter/season state reached through livestock tools.
- **Handler / engine mutation.** Hot spell lowers intake (`heatIntakeFactor`) and raises thermal health/mortality bands; `shearReliefActive` reduces strike exposure in husbandry scoring; `mitigateThermalLoad` applies shelter factors.
- **Scheduler/Night caller.** `advanceHerdForTick` (`livestock-tick.ts`) evaluates bands each night.
- **Persisted state + invariants.** Herd `healthPct`, `conditionScore`, shelter/housing; health bounded by invariants.
- **Observation / alert.** `buildObservation` publishes heat/stocking views and shear state; forecast warning is general, not a sheep-specific "shear before strike window" alert → Medium friction.
- **Ledger / NAV settlement.** Weather effects consume health/condition and thus downstream value write-downs; no direct cash.
- **Exact source symbols.** `heatIntakeFactor` `livestock-ration.ts:800`; `thermalBandsForDay` `:905`; `mitigateThermalLoad` `:861`; `shearReliefActive` `livestock-husbandry.ts:1616`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- Good = moderate/dry, bad = hot-humid with full fleece: both directions are modelled (intake, health, strike relief).
- "strike risk 0.15 shorn vs 0.4 unshorn" is a **brief-level figure**; the live seam is `shearReliefActive` in husbandry scoring, not a literal 0.15/0.4 constant pair in current source — record as figure-level drift (SH-05, Low).
