# Stage 4 — Weather and thermal conditions

**Verdict: Mostly functional.** Source-verified; runtime not re-probed. Finding SH-05 (Low, prose-level strike figures).

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Daily temp/humidity reach `heatIntakeFactor` | `engine/livestock-ration.ts:796-800`, caller `engine/livestock-tick.ts:236-237` | source-verified |
| Heat cuts intake and raises strike/health risk | `livestock-tick.ts:739`, `engine/livestock-welfare.ts:88-133` | source-verified |
| `shearReliefActive` gives thermal relief | `engine/livestock-husbandry.ts:1616` | source-verified |
| Season/strike state reaches health and wool quality | `engine/livestock-husbandry.ts`, `engine/animal-enterprises.ts:34-42` | source-verified |

## Full trace

- **Public tool/schema:** `husbandry_task action=shear`/`manage_grazing` (relief/pasture); forecast via `get_weather_forecast`/`buildObservation`.
- **Registration/availability:** weather tools provider-visible; husbandry requires an owned herd.
- **Handler:** `heatIntakeFactor({tMaxC, humidity})` (`livestock-ration.ts:800`) consumes persisted weather; `advanceHerdForTick` applies it (`livestock-tick.ts:236`).
- **Engine mutation:** intake reduction → lower reserves/gain; strike exposure from fleece state → health hit; clip grade from health (`animal-enterprises.ts:34-42`).
- **Scheduler/Night:** tick-driven (`engine/tick.ts:80`); weather seeded by `engine/weather.ts`.
- **Persisted state/invariants:** `healthPct`, `conditionScore`, `shearReliefActive`, fleece state; bounded by `state/invariants.ts:104`.
- **Observation/alert:** heat-window disclosures in `engine/observe-alerts.ts`; literal `0.15`/`0.4` strike probabilities not named constants (SH-05).
- **Ledger/NAV:** effect via herd value/condition; no separate cash post.
- **Exact symbols:** `heatIntakeFactor` `livestock-ration.ts:800`; `shearReliefActive` `livestock-husbandry.ts:1616`; `woolGradeForHerd` `animal-enterprises.ts:34`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Hot spell cuts intake and raises risk (pass at source). Observation discloses heat so agent can shear (pass). Seasonality/strike are live state, not cosmetic text (pass). Prose-vs-constant drift (SH-05).
