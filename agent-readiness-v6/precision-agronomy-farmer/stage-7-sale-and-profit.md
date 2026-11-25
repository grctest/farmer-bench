# Stage 7 — Sale and profit (precision agronomy)

**Stage verdict:** Not verifiable.

**Scope:** Harvest/sell the resulting crop via `sell_spot`/`sell_direct`/`sign_marketing_contract`; reconcile sensor, subscription, imagery, trial, scouting and intervention costs to yield, cash, receivables, inventory and NAV; repeat a second information cycle.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/markets.ts#marketsToolEntries`, `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries` | source-verified | Sale tools registered. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts:479-511` | source-verified | Livestock gating where relevant. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Phase gate. |
| Handler | `src/farmbench/tools/registry/markets-tool-sell-spot.ts:230-247` | source-verified | Delivery gate. |
| Engine mutation | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (108) | source-verified | Engine pricing. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` | source-verified | Receivable settlement. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Cash/lot bounds. |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | source-verified | Terminal NAV. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun` | source-verified | One-time posting/NAV. |

## Positive path

Information-driven crop lots can be sold through spot/direct/contract channels at engine prices, with sensor/subscription/trial costs already posted and terminal NAV available.

## Negative / guard path

Source-only analysis cannot prove information spending pays. No persona-pure ROI band exists; committed whole-farm artifacts show a seed-1 loss, and shared value-integrity defects (CHK-02/05) can distort NAV.

## Findings

- PRC-03 (High): no information-pure profitability evidence — [findings-and-fixes.md](findings-and-fixes.md).
