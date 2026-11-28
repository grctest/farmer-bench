# Stage 7 — Profit and boundary

Stage verdict: **Not verifiable (impossibility proven for four profiles)**. Evidence: **source-verified** arithmetic; no runtime probe.

## Scope

Reconcile establishment/care/harvest/sale/exit costs and both NAV bases through day 365; prove bearing-age impossibility arithmetically without changing the horizon or claiming dispatcher success.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | source supports all block postings. | source-verified |
| Reachable | Postings gated on real block/field state. | source-verified |
| Executed | `postLedgerEntry` in handlers. | source-verified |
| Effective | `harvestBlock:477` bearing gate is live; F17-01 arithmetic proven. | source-verified |
| Observable/recoverable | `paybackBeyondHorizon`/`noMonetizationPath` disclosed. | source-verified |
| Settled/durable | `assertExpansionState` and NAV buckets at commit/tick. | source-verified |
| Repeatable/economical | Strawberry cycle in-window; four named crops impossible; no persona margin measured. | source-verified |

## Complete trace

- **Public tool / action and schema:** block establishment/care/yield/harvest/sale/exit tools.
- **Registration and availability predicate:** Field and block state.
- **Handler:** Block handlers post capital/care/salvage; sale handler posts cash.
- **Engine mutation:** `perennialStandValueCents` and structure bucket feed NAV.
- **Scheduler / Night caller:** Canonical tick; care windows Night-derived.
- **Persisted state and invariants:** `assertExpansionState`, `assertStateInvariants`, `detailedNavSync`.
- **Observation / alert:** Payback warnings and years-to-bearing.
- **Ledger / NAV / settlement:** Structure bucket vs perennial-stand valuation distinct; `computeDetailedNav` reconciles.

Arithmetic proof: max in-run age = 1; apple 4, grape 3, peach 3, cherry 5 ⇒ `1 < 3/4/5` ⇒ `harvestBlock` returns `NOT_BEARING` ⇒ no lot, cash or realized harvest. Strawberry bearing age 1 is the disclosed in-window alternative.

Exact source symbols: src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES:36-113 / #harvestBlock:477; src/farmbench/engine/crop-valuation.ts#perennialStandValueCents; src/farmbench/engine/scoring.ts#scoreFarmRun / #computeDetailedNav; src/farmbench/engine/state/nav.ts#detailedNavSync.

## Positive path

Establish, care, harvest and sell strawberry; assert positive cash and correct NAV within one year.

## Negative / guard path

Establish apple/grape/peach/cherry; assert `NOT_BEARING` at day 365 and `paybackBeyondHorizon === true` (F17-01).

## Findings raised in this stage

F17-01. See `findings-and-fixes.md` for the ranked fix and proposed regressions.

## Evidence caveat

Source-only audit at commit `b22a8a34` (re-verified after `d65e9624`). Source arithmetic proves impossibility but cannot prove dispatcher success. No dispatcher, `bun test`, CLI or live provider run; horizon not changed. Persona: `--seed 1` (recorded, not executed); `standard` ruleset; `herd` detail; default opening; 365 days (1460 ticks).
