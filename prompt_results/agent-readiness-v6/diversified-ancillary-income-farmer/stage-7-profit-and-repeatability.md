# Stage 7 — Profit and repeatability

Stage verdict: **Not verifiable**. Evidence: **source-verified** (no runtime probe).

## Scope

Run two offering/settlement cycles or an equivalent second season path through day 365; test denied coverage, exhausted caps, duplicate annual settlement, retirement and invariant durability.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | source supports all diversified revenue/settlement tools. | source-verified |
| Reachable | Tools gated on real enterprise/cap state. | source-verified |
| Executed | Handlers and settlement tools run. | source-verified |
| Effective | State-derived economics; two accounting gaps remain (F18-01, F18-02). | source-verified |
| Observable/recoverable | Readouts and result codes disclose outcomes. | source-verified |
| Settled/durable | `assertDiversifiedState`/`assertStateInvariants` at commit/tick. | source-verified |
| Repeatable/economical | Second cycle proposed but not re-probed; no persona margin measured. | source-verified |

## Complete trace

- **Public tool / action and schema:** offering/settlement/retirement tools.
- **Registration and availability predicate:** Enterprise/cap prerequisites.
- **Handler:** Diversified handlers mutate state and post ledger entries.
- **Scheduler / Night caller:** Finance Night sweeps; annual settlement tools.
- **Persisted state and invariants:** `assertDiversifiedState`, `assertStateInvariants`.
- **Observation / alert:** `buildObservation` discloses diversified state.
- **Ledger / NAV / settlement:** Structures, liabilities and receivables in NAV; accounting gaps at F18-01/F18-02.

Exact source symbols: src/farmbench/engine/scoring.ts#scoreFarmRun; src/farmbench/engine/finance-system.ts#createFinanceSystem; src/farmbench/engine/observe.ts#buildObservation; src/farmbench/engine/state/invariants.ts#assertStateInvariants.

## Positive path

Run two offering/settlement cycles; assert durable invariants, single postings and correct NAV.

## Negative / guard path

Test denied coverage and exhausted caps; assert specific rejection with unchanged cash.

## Findings raised in this stage

None; economic viability not verifiable from source alone. See `findings-and-fixes.md`.

## Evidence caveat

Source-only audit at commit `b22a8a34` (re-verified after `d65e9624`). No dispatcher, `bun test`, CLI or live provider run; no persona margin measured. Runtime **not re-probed**. Persona: `--seed 1` (recorded, not executed); `standard` ruleset; `herd` detail; default opening; 365 days (1460 ticks).
