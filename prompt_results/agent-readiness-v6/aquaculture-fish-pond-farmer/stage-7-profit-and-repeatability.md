# Stage 7 — Profit and repeatability

Stage verdict: **Not verifiable**.

## Scope

Pond capital, stocking, care, harvest and sale postings; structure and fish lot in both NAV bases; restock and second cycle through day 365.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | Trace recorded in the cited source symbols listed below; no separate additional evidence. | source-verified |
| Reachable | Pond capital, stocking, care, harvest and sale postings; structure and fish lot in both NAV bases; restock and second cycle through day 365. | source-verified |
| Executed | Reads: `scoreFarmRun`, `computeDetailedNav`, `activeDomains`, `assertExpansionState`, `detailedNavSync`. | source-verified |
| Effective | No dedicated profit tool; settlement is distributed across build/stock/harvest/sale handlers. | source-verified |
| Observable/recoverable | Pond status and NAV breakdown are observable. | source-verified |
| Settled/durable | Cash, structure and inventory post once each (source-verified); no fixed-seed 365-day pond margin was measured. | source-verified |
| Repeatable/economical | Complete two bounded cycles in one season and assert capital, stocking, harvest and sale cash reconcile with NAV. / Attempt a second stock before harvest clearing; assert `ALREADY_STOCKED` and unchanged pond state. | source-verified |

## Complete trace

- **Public tool / action and schema:** Trace recorded in the cited source symbols listed below; no separate additional evidence.
- **Registration and availability predicate:** Pond capital, stocking, care, harvest and sale postings; structure and fish lot in both NAV bases; restock and second cycle through day 365.
- **Handler:** Reads: `scoreFarmRun`, `computeDetailedNav`, `activeDomains`, `assertExpansionState`, `detailedNavSync`.
- **Engine mutation:** No dedicated profit tool; settlement is distributed across build/stock/harvest/sale handlers.
- **Scheduler / Night caller:** Night aquaculture pass and finance/settlement systems run in fixed order; second cycle is gated by season windows and one-time stocking.
- **Persisted state and invariants:** Invariants validate ponds and expansion seams at every commit/tick.
- **Observation / alert:** Pond status and NAV breakdown are observable.
- **Ledger / NAV / settlement:** Cash, structure and inventory post once each (source-verified); no fixed-seed 365-day pond margin was measured.

Exact source symbols: src/farmbench/engine/scoring.ts#scoreFarmRun; src/farmbench/engine/scoring.ts#computeDetailedNav; src/farmbench/engine/state/nav.ts#detailedNavSync; src/farmbench/engine/state/invariants-extra.ts#assertExpansionState.

## Positive path

Complete two bounded cycles in one season and assert capital, stocking, harvest and sale cash reconcile with NAV.

## Negative / guard path

Attempt a second stock before harvest clearing; assert `ALREADY_STOCKED` and unchanged pond state.

## Findings raised in this stage

none. See `findings-and-fixes.md` for the ranked fix and proposed regression scenarios.

## Evidence caveat

Source-only audit. No dispatcher call, `bun test`, CLI run or live provider was executed; runtime behavior is **not re-probed**. Persona parameters: --seed 1 (persona parameter recorded; dispatcher run NOT executed); ruleset standard; livestock detail herd; opening scenario default/base opening state; horizon 365 days (1460 ticks).
