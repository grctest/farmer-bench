# Stage 7 — Profit

Whether the 365-day year rewards dry grain and punishes wet handling through fuel, shrink, dockage and spoilage.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | n/a | no dedicated profit tool |
| Reachable | n/a | — |
| Executed | n/a | — |
| Effective | source-verified | fuel debit (`drying.ts:1769-1777`), shrink (`grainNightShrinkLoss`), dockage (`settledLotPriceCents`), spoilage (`advanceStoredCropQuality`) |
| Observable/recoverable | pass | storage status risk |
| Settled/durable | pass | NAV/scoring |
| Repeatable/economical | **not verifiable** | no fixed-seed run |

## Trace

- Technical support: wet handling is penalised through multiple real postings; drying has a real fuel cost.
- Economic viability: cannot be proven source-only; one seed does not establish persona profitability.
- Source symbols: `grainNightShrinkLoss` `drying.ts:388`; `settledLotPriceCents` `market-sale-paths.ts`; `computeNav`/`scoreFarmRun` `engine/scoring.ts`.
- Evidence class: source-verified mechanism; economic result not verifiable.

Verdict: **Not verifiable** (economic); technical mechanism fully functional.
