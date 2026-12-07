# Gate 5 — Persistent

**Verdict: partial.**

Soil water, pest pressure, rotation inoculum, perennial history and repair stamps survive rollover; the deep-compaction carryover has no writer.

| Field | Trace |
|---|---|
| Public tool/action and schema | `get_soil_report`; campaign tool |
| Registration/availability predicate | `#availableToolsForState` |
| Handler | `invokeTool` |
| Engine mutation | `src/farmbench/engine/soil-grading.ts#deepCompactionCarryover`; `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure`, `#rotationWeedPressure`, `#yearsSinceCrop`; `src/farmbench/engine/perennial-blocks.ts#perennialBlockFactor` |
| Scheduler/Night caller | `src/farmbench/engine/observe-alerts.ts#deepCompactionCarryoverAlerts` (display only) |
| Persisted state | `field.deepCompaction`, pest pressure, field history, perennial `yieldHistory`/`frostInjuryPct`, `burstUntilDay` |
| Observation/alert | deep-compaction carryover alert under `DEEP_COMPACTION_CARRYOVER_ID` |
| Recovery action | deep tillage, prune, rotation |
| Buyer/disposal gate | soil grading / grade |
| Ledger/NAV settlement | `soilGradingQualityFactor` reads `deepCompaction` |
| Exact source symbol | `src/farmbench/engine/soil-grading.ts#deepCompactionCarryover` |
| Evidence class | source-verified |

## Finding W5-1 (Medium)

`deepCompactionCarryover` is called **only** from
`observe-alerts.ts#deepCompactionCarryoverAlerts`, which builds a display alert.
No rollover/settlement caller writes `carry.carried` back to
`field.deepCompaction`; the persisted value therefore never decays by
`DEEP_COMPACTION_ANNUAL_PERSISTENCE = 0.9`. The alert even advertises
`settlementInput: true` while the only effect is a notice. Fields keep 100% of
their compaction forever instead of 90% per crop year. Pest pressure, rotation
history and perennial yield history do persist correctly.
