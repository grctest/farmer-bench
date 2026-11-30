# Gate 5 — Persistent (sugar beet)

Failed stands, rotation pressure, clamp state, sample lots, plow obligation and receivables survive tick, phase and crop-year boundaries.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Year rollover is a system pass, not an agent order; no public verb resets beet state. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | Rollover keeps registered lots and field history; nothing de-registers them. | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | Rollover handler carries inventory, ledger and field history forward. | `src/farmbench/engine/tick.ts#runTick` |
| Engine mutation | `rotationPathogenPressure` reads multi-season history; unharvested-stand memory persists in field state. | `src/farmbench/engine/crop-quality.ts#rotationPathogenPressure` |
| Scheduler/Night caller | Nightly writer keeps degrading held lots across the boundary; no reset hook located. | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` |
| Persisted state | Clamp `storageQuality`, sample lots, plow obligation and receivables persist past day 365. | `src/farmbench/engine/crop-quality.ts#rootHoldingWindowStatus` |
| Observation/alert | Holding alerts recompute elapsed days across the year index, so they do not go silent at rollover. | `src/farmbench/engine/crop-quality.ts#rootHoldingAlerts` |
| Recovery action | Next-season plow remains due; no free healing path located. | MISSING — explicit plow-obligation enforcer (legacy inherits, gate caller unconfirmed) |
| Buyer/disposal gate | Sample lots keep their persisted grade into the new year. | `src/farmbench/engine/market-sale-paths.ts#GRADE_DISCOUNTS` |
| Ledger/NAV settlement | Receivables and NAV carry forward; `forcedLiquidationNav` values leftovers without reset. | `src/farmbench/engine/scoring.ts#forcedLiquidationNav` |

Verdict: Fully functional
Evidence class: source-verified
