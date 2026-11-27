# Stage 4 — Weather and thermal conditions

**Verdict:** Mostly functional. Daily temperature reaches the intake/thermal and flystrike paths, and observation publishes heat outlook. Residual: humidity/THI never reaches `heatIntakeFactor`, and strike penalties are gated behind an opt-in parasite programme. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Seeded daily tMax/tMin/humidity | `src/farmbench/engine/weather.ts` `dailyWeather`, `relativeHumidityForDay` — mapped in `lat.md/weather.md:11` | committed-artifact |
| `heatIntakeFactor(tMaxC)` 0.95@32C → 0.7@38C | `src/farmbench/engine/livestock-ration.ts:727-731` | source-verified |
| `heatFertilityFactor(tMaxC)` 1@≤27C → 0.5@38C | `src/farmbench/engine/livestock-ration.ts:716-720` | source-verified |
| Thermal bands consume tMax/tMin at tick | `src/farmbench/engine/livestock-tick.ts:178`; `src/farmbench/engine/livestock-ration.ts:791-809` | source-verified |
| Hot spell cuts intake via `herdDiscipline` | `src/farmbench/engine/livestock-husbandry.ts:406-426` | source-verified |
| Flystrike season ≥27C, strike 0.15 shorn / 0.4 unshorn, +mortality | `src/farmbench/engine/livestock-husbandry.ts:606-612`, `:658-672` | source-verified |
| Relief from shear is a live sheep-only state | `src/farmbench/engine/livestock-husbandry.ts:1383-1393`, `:412-419` | source-verified |
| Observation heat/THI and forecast | `src/farmbench/engine/observe-views.ts:1613-1630`, `:1490-1505` | source-verified |
| Seasonality/strike reaches health and wool | strike health penalty at `livestock-husbandry.ts:667`; `shearReliefActive` also gates shearing notice; wool grade does **not** read strike (see SH-04) | source-verified |

## Full trace

- **Public tool / exact schema.** Read-only `get_observation` / `get_weather_forecast` expose weather; `manage_livestock action=shelter` (`shelterKind`) and `shear_wool`/`husbandry_task shear` provide relief. No mutation tool accepts tMax/humidity; these engine inputs are state-derived.
- **Registration / availability.** `get_observation` in `registry/observe.ts:263`; `shear_wool` in `registry/crop-animal-expansion.ts:333`; `husbandry_task` in `registry/animal-care.ts:219` (available when a herd exists).
- **Handler.** Shear handler `animal-enterprises.ts:194-235`; husbandry shear `animal-care.ts:323-350`. Both stamp `woolLastShearYearIndex`. Shelter handler writes `herd.shelterKind`, consumed by `mitigateThermalLoad` (`livestock-ration.ts:747-775`).
- **Engine mutation.** `advanceHerdForTick` calls `thermalBandsForDay` (`livestock-tick.ts:178`) using run-seed weather; `herdDiscipline` (`:595`) applies heat intake multiplier (`livestock-husbandry.ts:410-426`) and parasite-programme penalties (`:250-284`). Night thermal health/mortality mitigated by shelter (`mitigateThermalLoad` at `:747`).
- **Scheduler/Night caller.** All thermal/strike health effects are applied when `night` is true (`livestock-tick.ts:607-608`); this is part of `runTick`'s canonical system order, not a work order.
- **Persisted state + invariants.** `herd.care.lastShearYearIndex/day`, `herd.shelterKind`, `herd.parasiteProgramme.flyControlWindowId/day`, `herd.healthPct`. Invariants bound health (`invariants-livestock.ts:274-277`).
- **Observation / alert.** Heat danger/threshold keyed on humidity in `observe-views.ts:1613-1630`; fly season at `:1713`; weather outlook at `:1490-1505`. Alerts name enabling tools (`observe-alerts.ts` domain alerts).
- **Ledger / NAV settlement.** Health/condition changes flow to `herd.valueCents` via `updateLivestock` and `livestockNavValueCents` (`scoring.ts:389-394`). No direct cash posting for heat.
- **Exact source symbols.** `heatIntakeFactor` `livestock-ration.ts:727`; `thermalBandsForDay` `:791`; `mitigateThermalLoad` `:747`; `advanceHerdForTick` `livestock-tick.ts:536`; `programmePenalties` `livestock-husbandry.ts:635`; `isFlySeason` `:610`; `shearReliefActive` `:1383`; `buildObservation` `observe.ts:1669`.
- **Evidence class.** source-verified.

## §3 specific checks

- **Moderate/dry vs hot-humid full fleece:** hot spell reduces intake (`:410-426`); flystrike strike 0.15 shorn vs 0.4 unshorn when a parasite programme is active (`:658-672`). Good/bad states are real state affecting health, not cosmetic text.
- **Drought empties hay budget:** winter/drought top-up draws from inventory (`livestock-tick.ts:847-884`), shortfall reduces condition via `herdSufficiency` (`:956-969`). Pass.
- **Observation tells a heat window is coming:** forecast/heat danger published (`observe-views.ts:1490-1505`, `:1613-1630`). Pass.
- **Humidity reaches `heatIntakeFactor`:** **fails** — the function takes only `tMaxC` (`livestock-ration.ts:727`); humidity only reaches the observation health view (`observe-views.ts:1613`). → **SH-13 (Low)**.
- **Seasonality reaches wool quality:** strike affects health but wool grade is constant A (SH-04), so strike never downgrades the clip. Partial.
