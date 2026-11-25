# Stage 6 — Premium settlement (welfare-premium)

**Stage verdict:** Partially functional.

**Scope:** `sell_product` through `sellLivestockProduct`, `process_livestock` lot creation, `cull_livestock`, `manage_livestock sell`, auction, `send_to_processing`, processor delivery; welfare price multiplier vs processor welfare floor, cash/receivable timing, inventory/head removal and `livestockSaleGate` parity.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`, `src/farmbench/tools/registry/markets.ts#marketsToolEntries` | source-verified | All outlets provider-visible. |
| Provider schema / aliases | `src/farmbench/tools/input-schema-fallbacks.ts` | source-verified | Product/grade/transport keys exposed. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Gate before mutation. |
| Handler | `src/farmbench/tools/livestock/registry-livestock-sales.ts` (572), `src/farmbench/tools/registry/markets.ts` (1200) | source-verified | `welfarePremiumMultiplier(welfareScore)`. |
| Engine mutation | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance` (541,609) | source-verified | Multiplier × floor applied at settlement. |
| Scheduler / Night caller | `src/farmbench/engine/finance-system.ts#createFinanceSystem` | source-verified | Receivables sweep. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Head/lot quantities bounded. |
| Observation | `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection` (1364–1369) | source-verified | Published multiplier matches sale path. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav` | source-verified | Premium posts to cash/receivable once. |

## Positive path

The per-herd welfare score feeds `welfarePremiumMultiplier` on `sell_product` (registry-livestock-sales.ts:572) and the processor path publishes the same canonical multiplier (markets.ts:1200); `livestockSaleGate` enforces withdrawal/quarantine/standstill before head or cash mutation on every outlet.

## Negative / guard path

Two source-verified residuals: `PROCESSOR_WELFARE_MINIMUM = 50` is duplicated locally in `livestock-health.ts:276` while the canonical floor is `WELFARE_MINIMUM_STANDARD` in `livestock-processing.ts:124`, so the two buyer-floor constants can drift; and `processorPickupOutcome` is fed the average `healthPct` of species herds (livestock.ts:600–604) rather than `herdWelfare(...).score`, so a pickup risk is a health proxy.

## Findings

- WP-03 (Low): duplicated welfare-floor constant — [findings-and-fixes.md](findings-and-fixes.md).
- WP-04 (Low): processor pickup uses health proxy — [findings-and-fixes.md](findings-and-fixes.md).
