# Stage 5 — Transport (welfare-premium)

**Stage verdict:** Fully functional.

**Scope:** `manage_livestock action=sell` with transport fields, `auction`, `processor_delivery`, `cull_livestock`, `send_to_processing`; actual condition/hours used, shrink/mortality, welfare violation and price effect on each path.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`, `src/farmbench/tools/registry/markets.ts#marketsToolEntries`, `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries` | source-verified | Sale paths M/A/E. |
| Provider schema / aliases | `src/farmbench/tools/input-schema-fallbacks.ts` (`transport`, `transportCondition`, `transportHours`, `hours`) | source-verified | Keys advertised and reported as ignored where applicable. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Routes to sales handlers. |
| Handler | `src/farmbench/tools/registry/markets.ts` (1040–1215), `src/farmbench/tools/registry/animal-care.ts` (715–799) | source-verified | `send_to_processing` and `processor_delivery`. |
| Engine mutation | `src/farmbench/engine/livestock-welfare.ts#transportWelfare` (285), `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance`, `#processorTransportSettlement` | source-verified | Condition/hours settle pay. |
| Scheduler / Night caller | `src/farmbench/engine/finance-system.ts#createFinanceSystem` | source-verified | Night sale settlement. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Head/inventory bounded on sale. |
| Observation | `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection` (1364) | source-verified | Welfare band drives expectations. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav` | source-verified | Welfare-adjusted payout posts once. |

## Positive path

`send_to_processing` now ignores caller `transport`/`transportCondition`/`transportHours`/`hours` (markets.ts:1052–1059) and computes `welfareAdjustedPayoutCents` from `herdWelfare`, `processorDeliveryAcceptance.priceMultiplier` and a state-derived `transportOutcome` (markets.ts:1180–1210), publishing both the actual multiplier and the published `welfarePremiumMultiplier`. `processor_delivery` calls `transportWelfare` with hours and records welfare delta/violations.

## Negative / guard path

Caller-provided gentle-transport labels cannot improve settlement: they are placed in `ignoredArgs`. A sub-floor delivery is rejected by `processorDeliveryAcceptance` before head/cash mutation. No stage-specific defect source-verified.

## Findings

None.
