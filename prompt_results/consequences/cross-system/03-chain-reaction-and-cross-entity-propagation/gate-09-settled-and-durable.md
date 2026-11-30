# Gate 9 — Settled and durable

Inventory, cash, receivables, liabilities, standing, and NAV post once and survive replay.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Sale, obligation, payroll, complaint tools post entries | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | Posting tools available in their phases | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | Dispatcher routes each posting once per call | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | Single-writer ledger seam | `src/farmbench/engine/advanced-reproduction.ts#postLedgerEntry` |
| Scheduler/Night caller | Uncovered obligations post once on Night | `src/farmbench/engine/finance/obligations-night.ts#postUncoveredObligation` |
| Persisted state | Standing and payable deltas persisted | `src/farmbench/engine/community.ts#communityStandingMultiplier` |
| Observation/alert | Invariants reject invalid rows on read | `src/farmbench/engine/effects.ts#assertStateInvariants` |
| Recovery action | Paid breaks post once; retries idempotent | `src/farmbench/engine/drying.ts#dryGrainLot` |
| Buyer/disposal gate | Refusals post no revenue | `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` |
| Ledger/NAV settlement | Dual-basis NAV; terminal settlement on forced-liquidation basis | `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#forcedLiquidationNav`, `#terminalSettlementPayout` |

Verdict: **Fully functional**
Evidence class: source-verified
