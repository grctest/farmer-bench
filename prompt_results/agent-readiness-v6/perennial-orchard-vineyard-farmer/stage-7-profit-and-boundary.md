# Stage 7 — Profit and boundary

Stage verdict: **Not verifiable (immunity proven for four profiles)**.

## Scope

Establishment/care/harvest/sale/exit costs and both NAV bases through day 365; bearing-age impossibility arithmetic.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | Trace recorded in the cited source symbols listed below; no separate additional evidence. | source-verified |
| Reachable | Establishment/care/harvest/sale/exit costs and both NAV bases through day 365; bearing-age impossibility arithmetic. | source-verified |
| Executed | Reads: `perennialStandValueCents`, `scoreFarmRun`, `computeDetailedNav`, `detailedNavSync`. | source-verified |
| Effective | No dedicated profit tool; valuation and scoring are engine-side. | source-verified |
| Observable/recoverable | NAV breakdown distinguishes stand value from structure value. | source-verified |
| Settled/durable | Cash and inventory post once (source-verified); no fixed-seed profitable block run was measured. | source-verified |
| Repeatable/economical | Establish/harvest/sell/exit strawberry; assert stand value disappears on exit and salvage is not double-counted. / Establish apple; assert `harvestBlock` returns `NOT_BEARING` at day 365 and the block carries NAV but no realizable cash (F17-01). | source-verified |

## Complete trace

- **Public tool / action and schema:** Trace recorded in the cited source symbols listed below; no separate additional evidence.
- **Registration and availability predicate:** Establishment/care/harvest/sale/exit costs and both NAV bases through day 365; bearing-age impossibility arithmetic.
- **Handler:** Reads: `perennialStandValueCents`, `scoreFarmRun`, `computeDetailedNav`, `detailedNavSync`.
- **Engine mutation:** No dedicated profit tool; valuation and scoring are engine-side.
- **Scheduler / Night caller:** `perennialStandValueCents` values a standing block; `scoreFarmRun` folds it into NAV alongside the structure bucket.
- **Persisted state and invariants:** Invariants hold across the year boundary; advisory yield has no NAV path.
- **Observation / alert:** NAV breakdown distinguishes stand value from structure value.
- **Ledger / NAV / settlement:** Cash and inventory post once (source-verified); no fixed-seed profitable block run was measured.

Exact source symbols: src/farmbench/engine/crop-valuation.ts#perennialStandValueCents; src/farmbench/engine/scoring.ts#scoreFarmRun; src/farmbench/engine/scoring.ts#computeDetailedNav; src/farmbench/engine/state/nav.ts#detailedNavSync.

## Positive path

Establish/harvest/sell/exit strawberry; assert stand value disappears on exit and salvage is not double-counted.

## Negative / guard path

Establish apple; assert `harvestBlock` returns `NOT_BEARING` at day 365 and the block carries NAV but no realizable cash (F17-01).

## Findings raised in this stage

none. See `findings-and-fixes.md` for the ranked fix and proposed regression scenarios.

## Evidence caveat

Source-only audit. No dispatcher call, `bun test`, CLI run or live provider was executed; runtime behavior is **not re-probed**. Persona parameters: --seed 1 (persona parameter recorded; dispatcher run NOT executed); ruleset standard; livestock detail herd; opening scenario default/base opening state; horizon 365 days (1460 ticks).
