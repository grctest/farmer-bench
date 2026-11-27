# Stage 4: Holding — bin/silo steward farmer

## Stage verdict

Partially functional (source-verified; runtime not re-probed).

## Scope

`manage_storage action=aerate` and `get_storage_status`; airflow caps, equilibrium moisture, fan cost, quantity/value changes, wet-holding advancement, heating notices and repeated calls.

## Evidence matrix

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `manage_storage action=aerate` (`tools/registry/storage.ts`) | source-verified |
| Provider schema / fallback | `lotId`, `airTemperatureC`, `airflowHours`, `exchangeRatePerHour`, `relativeHumidityPct`, `fanCostCentsPerHour` keys registered | source-verified |
| Dispatcher validation | `drying.ts#aerateGrainLot:1247-1266` bounds temperature [-40,60], airflow >0 capped at `AERATION_MAX_AIRFLOW_HOURS_PER_CALL`, exchange rate [0,1], humidity [0,100] | source-verified |
| Handler | `aerationEquilibriumMoisturePct` (1268) and `aeratedMoisturePct` (1272-1280) compute moisture; `grainGradeAfterDrying` reprices grade | source-verified |
| Engine mutation | Moisture/grade change persisted; fan cost posted once through `utilities`/`cash` (1285-1293) | source-verified |
| Scheduler / Night caller | `market-system.ts:405` advances wet-holding clocks; heating flag computed at `:411` | source-verified |
| Persisted state / invariants | Lot quantity conserved (moisture change only); `assertStateInvariants` | source-verified |
| Observation / alert | `siloHeatingRisk` notice with enabling tool; `get_storage_status` shows wet hours | source-verified |
| Ledger / NAV / scoring | Fan debit once; grade revaluation affects lot value | source-verified |

## Positive path

Aerating toward equilibrium lowers moisture, upgrades grade where warranted and charges a bounded fan cost; wet-holding clocks advance at Night.

## Negative / guard path

Out-of-range air/humidity or insufficient cash returns `VALIDATION_ERROR` / `INSUFFICIENT_FUNDS` with pristine state.

## Exact source citations

- `src/farmbench/engine/drying.ts#aerateGrainLot`, `#aerationEquilibriumMoisturePct`
- `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks`, `#siloHeatingRisk`
- `src/farmbench/engine/market-system.ts:405-415`

## Evidence labels

**source-verified**; no runtime probe.

## Stage-specific findings

- **H-42-1 (High):** `aerateGrainLot` computes `fanCostCents = Math.round(airflowHours * input.fanCostCentsPerHour)` (`drying.ts:1281`) from a caller-supplied rate that is not validated in `:1247-1266` and has no catalog authority. A caller can aerate for free or burn arbitrary cash. Fix: derive the rate from the catalog/equipment profile and echo caller values in `ignoredArgs`.
- **M-42-2 (Medium):** `siloHeatingRisk` is evaluated at `market-system.ts:411` only for notices/readouts (`observe-views.ts:433,490`) and is not an input to `grainNightShrinkLoss` (`:419-425`). A flagged heating lot therefore suffers only the ordinary moisture/spread shrink, so mitigation has no extra scoring reward beyond grade.
