# Gate 7 — Recoverable at real cost

Replant, frost salvage, re-hand-pick, sort, re-cool and diversion for pumpkin must be reachable, bounded and charged once without restoring free full value.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `plant_field` replant, `hold_produce` re-cool, harvest/sort/diversion orders | `tools/registry.ts#TOOL_REGISTRY`, `tools/registry/storage.ts#hold_produce` |
| Registration/availability predicate | Replant gated by emergence economics; re-cool requires the lot to exist | `engine/timing-curves.ts#replantTriggered`, `engine/timing-curves.ts#replantEconomics` |
| Handler | Recovery completions post bounded effects with residual damage in the report | `engine/crop-completion.ts#applyCropWorkOrderCompletion` |
| Engine mutation | `produceHoldingLoss` re-prices from corrected conditions but accrued loss is not erased | `engine/crop-quality.ts#produceHoldingLoss` |
| Scheduler/Night caller | Night applies corrected conditions going forward only | `engine/tick.ts#runTick`, `engine/market-system.ts` |
| Persisted state | Replant debt, labour records and corrected T/RH persist; original damage stays in history | `engine/state/field-state.ts`, `engine/state/storage-state.ts` |
| Observation/alert | Postharvest and contract notices disclose what recovery can still save | `engine/observe-alerts.ts#postharvestAlerts` |
| Recovery action | Replant, salvage pick, sort, re-cool, feed/compost diversion — each with real input cost | `engine/timing-curves.ts#replantEconomics`, `engine/postharvest.ts#POSTHARVEST_LABOUR_CENTS_PER_MINUTE` |
| Buyer/disposal gate | Diverted lots leave the saleable pool; resale faces the same grade truth | `engine/market-sale-paths.ts#settledLotPriceCents` |
| Ledger/NAV settlement | Each recovery posts its own ledger line once; no damage refund | `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#computeNav` |

Recovery is paid and bounded, but bruise recovery is unpriced: sorting a bruised lot has no dedicated costed action with a stated effect, so the residual-damage claim for bruise rests on generic diversion rather than a bounded salvage mechanic.

Verdict: Partially functional. Evidence class: source-verified.
