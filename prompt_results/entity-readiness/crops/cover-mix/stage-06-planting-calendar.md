# Stage 6 — Planting calendar: right, too early, too late

## Claim under audit

Check slope/gate/deadline coherence for a null-yield crop.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `plant_intercrop` / `plant_crop` |
| Registration + availability predicate | planting registry |
| Handler | timing-curves.ts#plantingDateYieldFactor:165; #finalPlantingCoverage:969 |
| Engine mutation | Stand plantedDay/initialQuality mutate |
| Scheduler / Night caller | Planting work order binds drill |
| Persisted state + invariants | FINAL_PLANTING_DAYS.cover_mix = 278 (:920) |
| Observation / alert | get_field_status publishes gate |
| Ledger / NAV settlement | Seed cost posts |
| Exact source symbols | timing-curves.ts:134-141,920,982; cover_mix.json:11-43 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | Window and 4 °C gate live | cover_mix.json:11-43; timing-curves.ts:140 | source-verified | PASS |
| 2 | Deadline advisory (non-RMA) for null-price crop | timing-curves.ts:918-920 | source-verified | PASS |
| 3 | 4 °C gate vs 0 °C GDD base | cover_mix.json:5 vs timing-curves.ts:140 | source-verified | GAP — CM-02 |

## Gate assessment

| Gate | Assessment | Note |
| --- | --- | --- |
| Exposed | PASS | pass |
| Reachable | PASS | pass |
| Executed | PASS | pass |
| Effective | PASS | pass |
| Observable and recoverable | PASS | pass |
| Settled and durable | PASS | pass |
| Repeatable and economical | NOT VERIFIED | No runtime probe or complete source trace in this pass |

## Findings pinned to this stage

- **CM-02 (Low, open)** — Soil-temperature gate is 4 °C while the GDD base is 0 °C

## Stage verdict

Stage 6 verdict: coherent except the documented gate/base mismatch (CM-02).
