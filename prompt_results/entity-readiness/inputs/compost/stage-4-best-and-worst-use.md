# Stage 4: Best and worst use

Entity `compost`. Setup: seed 42 · current ruleset (`realism_v1`) · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| Best use | Apply during vegetative stages: uptake ×1.04, water ×1.08, 18 kg N/ha spread over the active window (`src/farmbench/engine/soil-amendments.ts:28-37`; `src/farmbench/engine/agronomy.ts:1795, 1969, 1391`). | source-verified |
| Window | Flowering, grain-fill and mature stands are refused (`src/farmbench/engine/soil-amendments.ts:102-111`). | source-verified |
| Worst use: stacking | A third simultaneously active record of the same id books 900 ¢/acre waste (`:214-275`). | source-verified |
| Worst use: expiry | Records stop contributing after their authored duration; a 30-day expiry alert fires first (`:378-430`). | source-verified |
| Idempotency | A repeat on the same clock stamp is acknowledged with cost 0 and no second record (`:250-262`). | source-verified |
| Waste observability | Over-application and expiry alerts name `apply_soil_amendment` (`:387-430`). | source-verified |
| Cap | Uptake capped at 1.2, water uplift at 0.3 (`:73-74, 488-504`). | source-verified |

## Trace

- Public tools: `apply_soil_amendment`, `get_amendment_status`.
- Engine mutation: `applySoilAmendment` (`src/farmbench/engine/soil-amendments.ts:221-376`).
- Persisted state: `field.amendments`.
- Observation/alert: `amendmentAlerts` (`:387-430`).

## Findings

- **C-1 (High):** the out-of-window refusal is an unregistered code → `HARNESS_ERROR` (see stage 3). This is the "worst use" path: an agent applying too late gets a harness fault instead of a clear domain rejection.
- **C-2 (Medium):** expired records are never pruned. Records are only ever appended (`src/farmbench/engine/soil-amendments.ts:355, 473`), there is no removal anywhere, and the cap is checked before anything else (`:246-249`). After six lifetime applications on one field, `RECORD_CAP_EXCEEDED` blocks amendments forever even when every record is long expired.

## Stage verdict

**Partial.** Good use is rewarded and over-stacking is penalised, but the late-window path is misclassified and the lifetime cap eventually closes the tool permanently.
