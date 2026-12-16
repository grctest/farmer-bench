# Stage 8 — Profit and repeatability

**Verdict: partially functional (technical); economic viability not established.**

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Cost reconciliation | pass | raw stems, line capital, labour/energy, spoilage and packaging (none) post once; revenue settles once | source-verified |
| Second batch/sale cycle | pass | lines persist; batches bounded and repeatable; second flower cut feeds a new batch | source-verified |
| Year boundary | pass | year-keyed lots and expiry stamps; processing Night repeats | source-verified |
| NAV | partial | finished goods in shared inventory; no flower NAV line (VA-4) | source-verified |
| 365-day terminal state | not probed | no authorized run | not re-probed |
| Economic viability | not established | line capital 1.2-1.8M cents plus labour versus provisional 3,600-5,800c/kg; not simulated | not verifiable |

## Trace

- Cash/NAV: `postLedgerEntry`, `scoreFarmRun`, `detailedNavSync` (`state/nav.ts`).
- Invariants: `assertValueAddedState`, `assertHistoryAndGradedLots`, `assertCertifications` (`invariants-extra.ts`).

## Notes

The chain is live end to end. Whether a bouquet line pays back its 1.8M cents of capital at 4,200 c/kg with 40 labour-min/kg is exactly the kind of question a fixed-seed run must answer; no payback is claimed here.
