# Stage 6 — Sale and profit (greenhouse)

**Stage verdict:** Not verifiable.

**Scope:** `sell_direct`, eligible `sell_spot`, `sign_specialty_contract`/`settle_specialty_contract`, `sign_marketing_contract`; channel acceptance, standing/capacity, certification/identity gates, delivery windows, receivables and fixed-seed structure/line/energy payback over 365 days.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries`, `src/farmbench/tools/registry/markets-specialty.ts#specialtyMarketToolEntries` | source-verified | Direct/specialty channels registered. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas` | source-verified | Exposed. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Phase gate. |
| Handler | `src/farmbench/tools/registry/markets-specialty.ts:1027-1035` | source-verified | Lot value passthrough. |
| Engine mutation | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (108), `src/farmbench/engine/specialty-contracts.ts` | source-verified | Engine pricing/contract state. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` | source-verified | Receivable settlement. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Lot/cash bounds. |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | source-verified | Lot/channel views. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun` | source-verified | One-time posting/NAV. |

## Positive path

A graded protected-crop lot can sell through direct or specialty channels at engine-derived prices, posting cash or receivables once and reducing inventory.

## Negative / guard path

Source-only analysis cannot prove payback. GH-01/GH-02 can corrupt graded-lot value or crash a later tick, and no protected-pure profitable reference exists; committed whole-farm artifacts show a seed-1 loss.

## Findings

- GH-03 (High): no protected-pure profitability evidence — [findings-and-fixes.md](findings-and-fixes.md).
