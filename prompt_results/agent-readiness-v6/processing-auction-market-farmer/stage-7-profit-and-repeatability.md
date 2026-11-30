# Stage 7 — Profit and repeatability (processing/auction farmer)

**Stage verdict: Not verifiable.** Source confirms outlet settlement and terminal-state support mechanics, but no fixed-seed persona probe was run.

## Evidence matrix

| Claim | Source symbol / file | Evidence class | Status |
|---|---|---|---|
| Wrong-routing/blocked sales/missed pickups change net cash | `auctionSale:472`, `processorTransportSettlement:834`, `settleDueProcessing` caller `:324`, `postLedgerEntry:141` | source-verified | pass (mechanics) |
| Counterfactual lens | lens `43-live-animal-auction-farmer` (seed 3, metric nav, delta 418333) `docs/reference/scripted-year-baseline.json` | committed-artifact | PA-03 (Low) |

## Complete trace

- **Public tools / registration / handlers:** all outlet tools above.
- **Engine → Night → settlement:** market system, settleDueProcessing, ledger.
- **Persisted state / invariants:** bounded records, `assertStateInvariants:115`.
- **Observation / alerts:** gate/slot readouts.
- **Ledger / NAV:** `scoreFarmRun:968`.
- **Repeatability:** not runtime-probed.

**PA-03 (Low):** publish a fixed-seed outlet-lens counterfactual with a reviewed floor. Positive: net-optimal routing shows a positive cash/NAV delta. Negative: wrong routing/blocked sales show lower net cash. Economic viability remains **Not verifiable**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) PA-03 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/market-system.ts#depositFuturesMargin`, `src/farmbench/engine/market-system.ts#settleDueProcessing`.
Changed files: `src/farmbench/engine/market-system.ts`, `src/farmbench/engine/markets.ts`, `src/farmbench/engine/livestock-sale-gate.ts`, `src/farmbench/tools/registry/markets.ts`. Historical stage analysis above is retained; no runtime probe was run.
