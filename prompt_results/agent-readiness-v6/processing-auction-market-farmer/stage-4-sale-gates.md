# Stage 4 — Sale gates (processing/auction farmer)

**Stage verdict: Fully functional.** Every live-animal, auction, processor, product-lot and carcass outlet enforces the same authoritative gate with non-destructive rejection and enabling-tool guidance.

## Evidence matrix

| Claim | Source symbol / file | Evidence class | Status |
|---|---|---|---|
| Single authoritative gate and code set | `livestockSaleGate`, `LIVESTOCK_SALE_GATE_CODES` (`livestock-sale-gate.ts:52-54`) | source-verified | pass |
| Standstill/quarantine/withdrawal/certificate/deadstock | `saleGateForHerd` (`livestock-cohorts.ts`), `checkLivestockSaleAllowed:92`, `withdrawalTicksRemaining:66`, `arrivalStandstill:1266`, `certificateForHerd:408`, `orderStandstill:201` | source-verified | pass |
| All-outlet parity | every outlet calls `livestockSaleGate` | source-verified | pass |

## Complete trace

- **Public tools:** `cull_livestock`, `process_livestock`, `send_to_processing`, `manage_livestock action=auction|processor_delivery|sell`, `sell_product`.
- **Registration / availability:** `livestockToolEntries:81`, `marketsToolEntries:223`; `availableToolsForState:715`.
- **Handler → engine:** gate check before mutation; forwarded codes; rejection leaves state unchanged.
- **Scheduler / Night caller:** standstill/withdrawal clocks tick Nightly.
- **Persisted state / invariants:** no state change on rejection; `assertStateInvariants:115`.
- **Observation / alert:** specific code + enabling tool.
- **Ledger / NAV:** no posting on rejection.
- **Repeatability:** retry after recovery.

No open finding at this stage.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Fully functional by source** — no still-open finding in `findings-and-fixes.md` maps to this stage. Implementation context: New/relevant symbols: `src/farmbench/engine/market-system.ts#depositFuturesMargin`, `src/farmbench/engine/market-system.ts#settleDueProcessing`.
Changed files: `src/farmbench/engine/market-system.ts`, `src/farmbench/engine/markets.ts`, `src/farmbench/engine/livestock-sale-gate.ts`, `src/farmbench/tools/registry/markets.ts`. Historical stage analysis above is retained; no runtime probe was run.
