# Stage 5 — Standstill and sale gates (biosecurity)

**Stage verdict:** Fully functional.

**Scope:** movement certification vs `livestockSaleGate` on `manage_livestock sell`, `cull_livestock`, `process_livestock`, `send_to_processing`, `sell_product`, auction and processor delivery; arrival standstill, quarantine, withdrawal, deadstock, cohort scope and certificate prerequisites.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock`, `src/farmbench/tools/registry/markets.ts#marketsToolEntries`, `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` | source-verified | All sale outlets M/A/E. |
| Provider schema / aliases | `src/farmbench/tools/input-schema-fallbacks.ts` | source-verified | Sale/transport keys exposed. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Gate before mutation. |
| Handler | `src/farmbench/tools/livestock/registry-livestock.ts#sellLivestock`, `src/farmbench/tools/registry/markets.ts` | source-verified | Delegate to authoritative gate. |
| Engine mutation | `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd` (1312–1353), `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed`, `#withdrawalTicksRemaining` | source-verified | `QUARANTINE_BLOCK`/`STANDSTILL_BLOCK`. |
| Scheduler / Night caller | `src/farmbench/engine/finance-system.ts#createFinanceSystem` | source-verified | Settlement after gate. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Head/lot/value bounded. |
| Observation | `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection` (1389–1396) | source-verified | Withdrawal/standstill flags. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | Cash only after gate passes. |

## Positive path

`saleGateForHerd` returns `QUARANTINE_BLOCK` for a quarantined herd (livestock-cohorts.ts:1333–1338) and `STANDSTILL_BLOCK` for a day-0 arrival (1346–1353), releasing after the window; `livestockSaleGate` composes withdrawal and certificate checks across every outlet, and rejected calls do not debit inventory/head/cash.

## Negative / guard path

Caller-supplied price/grade/transport arguments cannot bypass the gate; all outlets share the authoritative gate. No stage-specific defect source-verified.

## Findings

None.
