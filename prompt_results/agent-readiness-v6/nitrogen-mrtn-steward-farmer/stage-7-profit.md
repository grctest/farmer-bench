# Stage 7 — Profit

Whether the 365-day year rewards right-rate/right-time N and punishes over-application through cost, loss and quality.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | n/a | no dedicated profit tool |
| Reachable | n/a | — |
| Executed | n/a | — |
| Effective | source-verified | N cost through fertilizer account; loss through leaching/denitrification (`soil.ts#nitrateLeachingKgHa`, `dailyDenitrificationLossKgHa`); quality through sufficiency |
| Observable/recoverable | pass | `get_nutrient_status`, `get_nitrogen_balance` |
| Settled/durable | pass | NAV/scoring |
| Repeatable/economical | **not verifiable** | no fixed-seed run |

## Trace

- Technical support: right-rate guidance is shared with the builder; over-application is priced through product cost and loss terms.
- Economic viability: cannot be proven source-only; a single seed does not establish persona profitability.
- Source symbols: `nutrientMassBalance` `engine/soil.ts`; `computeNav`/`scoreFarmRun` `engine/scoring.ts`.
- Evidence class: source-verified mechanism; economic result not verifiable.

Verdict: **Not verifiable** (economic); technical mechanism fully functional.
