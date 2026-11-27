# Stage 6 — Production and sale (solo)

**Stage verdict:** Partially functional.

**Scope:** Whichever crops/animals the solo farm runs: public path to a sellable lot, delivery/direct sale, cash/receivable, inventory reduction and NAV, with all sale gates and rejection recovery.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/markets.ts#marketsToolEntries`, `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` | source-verified | Sale tools registered. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts:479-511` | source-verified | Livestock gating. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Phase gate. |
| Handler | `src/farmbench/tools/registry/markets-tool-sell-spot.ts:230-247`, `src/farmbench/tools/livestock/registry-livestock-sales.ts:575` | source-verified | Delivery/safety gates. |
| Engine mutation | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | source-verified | Unified gate and pricing. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` | source-verified | Receivables settle. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Lot/cash invariants. |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | source-verified | Lot views. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun` | source-verified | One-time posting. |

## Positive path

A solo-produced crop or livestock lot can be delivered or sold direct; the engine quotes price, gates safety/withdrawal, reduces inventory and posts cash or receivables once.

## Negative / guard path

Rejected sales preserve the lot for retry. Shared value-integrity defects apply: free feed reserve value (CHK-02) and retained herd value after mortality (CHK-05) inflate NAV on owner-fed runs.

## Findings

- SOL-03 (Medium): shared free-feed value inflates solo NAV — [findings-and-fixes.md](findings-and-fixes.md).
