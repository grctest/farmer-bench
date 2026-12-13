# Stage 4: Best and worst use

Entity `biochar`. Setup: seed 42 · current ruleset (`realism_v1`) · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| Best use | Apply during vegetative stages: uptake ×1.07 and water ×1.12 for 730 days (`src/farmbench/engine/soil-amendments.ts:38-46`; `src/farmbench/engine/agronomy.ts:1795, 1969`). | source-verified |
| Window | Flowering, grain-fill and mature stands are refused (`src/farmbench/engine/soil-amendments.ts:102-111`). | source-verified |
| Worst use: stacking | A third simultaneously active record of the same id books 900 ¢/acre waste (`:214-275`). | source-verified |
| Worst use: expiry | Records stop contributing after the authored duration; a 30-day expiry alert fires first (`:378-430`). | source-verified |
| Idempotency | A same-day repeat returns `OK` with cost 0 and no second record (`:250-262`). | source-verified |
| Caps | Uptake 1.2, water uplift 0.3 (`:73-74, 488-504`). | source-verified |
| Observability | Over-application and expiry alerts name `apply_soil_amendment` (`:387-430`). | source-verified |

## Trace

- Public tools: `apply_soil_amendment`, `get_amendment_status`.
- Engine mutation: `applySoilAmendment` (`src/farmbench/engine/soil-amendments.ts:221-376`).
- Persisted state: `field.amendments`.
- Observation/alert: `amendmentAlerts` (`:387-430`).

## Findings

- **B-1 (High):** the late-window path is a harness error instead of a domain rejection (see stage 3).
- **B-2 (Medium):** expired records are never pruned. Records are only appended (`src/farmbench/engine/soil-amendments.ts:355, 473`), no removal exists, and the cap is checked first (`:246-249`), so after six lifetime applications the tool is permanently blocked even when all records are expired.

## Stage verdict

**Partial.** Good use is rewarded and over-stacking is penalised, but late use is misclassified and the lifetime cap eventually closes the tool.
