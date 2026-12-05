# 21.7 Profit and repeatability — hedge P&L, patronage, NAV bases
Header: seed `1` (label only, NOT run) · single ruleset · standard opening · 365d · runtime NOT re-probed.

| Aspect | Evidence | File:symbol | Class | Gate |
|---|---|---|---|---|
| Combined NAV | `scoreFarmRun` holding/forced bases (scoring.ts:1033, prompt19 §07); coop equity bucket via `coopEquityValueCents` (scoring:177); receivables/margin accounts in ledger chart | source-verified | Settled ✓ mechanism |
| Repeat cycles | forward contracts are per-contract records settled by Night sweep (marketing-contracts:780) — new sign after settle is a new record; options positions expire/settle once (`status!=='open'` guard options.ts:400, lifecycle :79); patronage once/year guard (transfers-night:66) permits year-2 repeat | source-verified | Repeatable ✓ |
| Guard paths | insufficient cash: coop call defers w/ cap (coop-system:360-410), futures deposit INVALID_DEPOSIT (market-system:1144), option settle no-op when closed (options:400-406) | source-verified | Fail-safe ✓ except F21-01 deferral exploit |
| Invariants | `assertAdvancedSystemsState:212` (invariants-advanced-systems.ts) called from `assertStateInvariants:202`; tick asserts every phase (tick.ts:117) | source-verified | ✓ |
| Economics | hedge P&L depends on marks/fees above; no persona run; reference driver is crop+layer scripted (README:5), not hedging | committed-artifact | **Not verifiable** |

A second contract/position cycle is source-plausible; shortfall/default/expiry paths all have live Night or tool settlement. The one repeatability hole is indefinite futures cure deferral (F21-01), which also distorts repeat-cycle economics. **Verdict: Partial (technical), Economic Not verifiable.**
