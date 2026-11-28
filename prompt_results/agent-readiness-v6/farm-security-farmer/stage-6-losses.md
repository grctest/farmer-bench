# Stage 6: Losses — farm-security farmer

Evidence class policy (re-run 2026-11-28, current `src/` at `b22a8a34`):
- **source-verified** — traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **committed-artifact** — a prior dated report (2026-11-27); a lead only, not proof that today's source behaves identically.
- **runtime-probed** — a fixed-seed public-dispatcher execution; none was authorized or run, so runtime behavior is **not re-probed**.
- **historical** — a prior-audit claim not re-established against current source.

Design context: 365-day horizon, four-phase day clock. Seed/ruleset/opening scenario/horizon are recorded where the design documents them, but **no run evidence is claimed**. `bun test`, the full check chain, and live model providers were not run. A source-only audit can establish a defect or an arithmetic impossibility; it cannot establish runtime success or one-seed profitability. Prior `agent-readiness*/` / `code-quality*/` reports were consulted only after current findings were formed.

## Verdict
Technical support: **Partially functional**.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Theft event generation / timing | `engine/finance/transfers-night.ts:163` | source-verified | pass |
| Severity loss scaled by deterrence | `engine/finance/transfers-night.ts:175` | source-verified | pass |
| Cash cap / one posting | `engine/finance/transfers-night.ts:175` | source-verified | partial: no receivable (F3) |
| Invariants / scheduled items intact | `state/invariants.ts:106` | source-verified | pass |

## Complete trace
- **Public tool/schema**: No new tool; Night finance pass.
- **Registration/availability**: Theft event with `startTick === clock.ticks`.
- **Handler**: `theftNight` consumes event once.
- **Engine mutation**: Loss scaled by `theftDeterrenceFactor`, capped by cash, posted to ledger.
- **Scheduler/Night caller**: Night ordering in `createFinanceSystem`.
- **Persisted state/invariants**: No receivable for uncovered portion (F3).
- **Observation/alert**: Loss observable via notices.
- **Ledger/NAV settlement**: Single `postLedgerEntry`; NAV liability missing (F3).
- **Exact symbols/evidence**: Source-verified.

## Gate assessment
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias), **Reachable** (`availableToolsForState`, prerequisites, phase locks, capacity/cash), **Executed** (dispatcher validation/normalization → handler → engine; scheduler/Night callers live), **Effective** (persisted truth, not caller labels, consumed by dependents and every sale outlet), **Observable and recoverable** (status/alerts name the next enabling tool; rejections non-destructive), **Settled and durable** (ledger/NAV post once; invariants survive tick/phase/year), **Repeatable and economical** (second cycle works; technical support reported separately from economic viability).

- **Gate result for this stage**: Executed pass; Settled partial (F3).

## Findings
F3 (Medium), F1 (Medium). Source-verified.
