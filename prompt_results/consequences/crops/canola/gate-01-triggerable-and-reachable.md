# Gate 1 — Triggerable and reachable (canola)

Verdict: **Partial (source-verified pieces, not re-probed).**

| Trace element | Evidence |
|---|---|
| Public tool/action & schema | Planting/harvest work orders; hive placement; exact schemas not enumerated. |
| Registration / availability | `TOOL_REGISTRY`; predicate not traced. |
| Handler | `plantingFrostStandFails` (`src/farmbench/tools/work-order-planning.ts:354`); `requiredHivesPerAcre` (`src/farmbench/engine/bees.ts:650`). |
| Engine mutation | Failed/crusted stand, pollination shortfall, shatter loss. |
| Scheduler/Night caller | Night agronomy (`agronomy.ts:1939`). |
| Persisted state | `cropStand`, lot. |
| Observation/alert | Shatter alert exists at `src/farmbench/engine/observe-alerts.ts:1335`. |
| Recovery | Replant / hive / spray. |
| Buyer/disposal gate | `settledLotPriceCents`. |
| Ledger/NAV | Not traced. |
| Source symbol | `plantingFrostStandFails`, `canolaShatterPct`. |
| Evidence class | source-verified call sites. |

March planting on a 5.5 lb/ac seed rate is exposed to crusting and frost; the dispatcher path is not
re-probed.
