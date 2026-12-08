# Stage 3 — Nectar desiccation

Does a dry regime cut honey gain to near zero?

Verdict: **Indirect.** Drought reduces forage and drains colony health, but it does not directly scale the nectar-flow multiplier. Evidence class: source-verified.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Tool/schema | N/A | Weather is engine-driven. |
| Registration/availability | Live | `forageIndex` (`src/farmbench/engine/apiary-quality.ts:398-448`). |
| Handler | Live | `droughtDesiccationFactor` (`:107-110`). |
| Engine mutation | Partial | Drought enters `forageWeather` (`src/farmbench/engine/bees.ts:1200-1208`) and dearth health (`:1192-1196`, `:1236-1246`), but `nectarFlow` (`:1213-1223`) does not multiply by drought. |
| Scheduler/Night caller | Live | Nightly apiary tick. |
| Persisted state/invariants | Live | Colony health/population. |
| Observation/alert | Live | `forageIndex` in apiary view. |
| Ledger/NAV | Indirect | Health/population loss. |

## Per-stage trace

- `droughtDesiccationFactor(severity) = max(0, 1 - 1.25 * min(1, severity))` (`src/farmbench/engine/apiary-quality.ts:107-110`): 0.6 → 0.25, 1.0 → 0.
- `forageIndex` multiplies temperature, wind, rain, frost, bloom (`FORAGE_DEARTH_FLOOR` = 0.3), smoke and drought (`:433-445`).
- In `bees.ts`, `nectarFlow` is `daily_nectar_flow_kg * placementFactor * bloomMultiplier * (1 - sitingHazard) / 4 * water.nectarFactor` (`:1213-1223`). Drought is absent from this product.
- Drought does set `forageDearth` once `droughtSeverity >= DROUGHT_DEARTH_SEVERITY` (0.6) (`:80`, `:1192-1196`), which after the grace ticks debits health and population (`:1236-1246`).

## Gap

- "Dry regime cuts honey to near zero" is only true indirectly (via colony health/population and the forage readout), not via the honey-flow term. A colony in a severe drought still accrues full nectar flow while in season and queenright. See [F34-02](findings-and-fixes.md).
- The desiccation factor is 0.25 at severity 0.6 and 0 at full severity (`apiary-quality.ts:107-110`), so at severity 1.0 the forage index does zero from drought (corrected in the enhancement pass; the original "floor 0.25 at full severity" was wrong).
- Correction (enhancement pass): honey accrual is `nectarFlow * (population/10000) * (health/100) * forageWeather` (`bees.ts:426-431`), so the drought factor in `forageWeather` does reduce honey even though `nectarFlow` itself lacks it.
