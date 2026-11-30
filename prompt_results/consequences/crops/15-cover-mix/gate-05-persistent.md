# Gate 5 — Persistent (cover mix)

Unterminated stands, seedbanks, residue and lost credit survive tick, phase and crop-year boundaries; the new year inherits the legacy.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Year rollover is a system pass, not an agent order; no public verb clears the intercrop or seedbank. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | Rollover keeps registered intercrops, seedbanks, residue and watermarks. | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | Rollover handler carries field state, ledger and watermarks forward. | `src/farmbench/engine/tick.ts#runTick` |
| Engine mutation | `advanceWeedSeedbank` state and the unterminated intercrop record persist; no reset hook located. | `src/farmbench/engine/soil.ts#advanceWeedSeedbank`, `src/farmbench/engine/intercropping.ts#intercropFactor` |
| Scheduler/Night caller | Seasonal passes keep advancing seed set across the boundary. | `src/farmbench/engine/agronomy.ts#createAgronomySystem` |
| Persisted state | Unterminated stand, `weedSeedbank`, residue, lost N/quality/weed legacy and the service-credit watermark persist past day 365. | `src/farmbench/engine/soil.ts#advanceWeedSeedbank` |
| Observation/alert | Biomass and seed-set alerts recompute across the year index, so they do not go silent at rollover. | `src/farmbench/engine/intercropping.ts#intercropAlerts` |
| Recovery action | Spring termination remains due; charged once in the new year with residual loss. | `src/farmbench/engine/intercropping.ts#terminateIntercrop` |
| Buyer/disposal gate | No lot exists to reset; the credit watermark blocks re-claim (caller unconfirmed, see findings). | `src/farmbench/engine/scoring.ts#soilServiceCreditCents` |
| Ledger/NAV settlement | Watermark and NAV carry forward; `forcedLiquidationNav` values leftovers without reset. | `src/farmbench/engine/scoring.ts#forcedLiquidationNav` |

Verdict: Fully functional
Evidence class: source-verified
