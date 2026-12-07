# Gate 2 — Immediate and stateful (sunflower)

Verdict: **Partial (source-verified).**

| Trace element | Evidence |
|---|---|
| Public tool/action | Plant / hive / Night tick. |
| Handler | `advanceFieldCrop` via `agronomy.ts:1939`; `pollinationFactor`. |
| Engine mutation | Stand quality history, pollination shortfall, `infectionPressure`. |
| Scheduler/Night caller | `agronomy.ts:1939`. |
| Persisted state | `cropStand.qualityHistory`, `cumulativeQuality`, pest pressure. |
| Observation/alert | Telemetry only (not verified). |
| Recovery | n/a. |
| Buyer/disposal gate | n/a. |
| Ledger/NAV | n/a. |
| Source symbol | `pollinationSensitivity` (`bees.ts:655`), `etWaterQualityFactor` (`agronomy.ts:166`). |
| Evidence class | source-verified. |

The first persisted effect is stand quality and pest pressure, which later drive yield and grade.
