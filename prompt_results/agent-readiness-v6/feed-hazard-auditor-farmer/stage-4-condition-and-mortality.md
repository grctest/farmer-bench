# Stage 4: Condition and mortality — feed-hazard auditor farmer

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
| Reserve quality | `engine/livestock-reserves.ts#reserveQualityReport` | source-verified | pass |
| Condition drift | `engine/livestock-reserves.ts#conditionDrift` | source-verified | pass |
| Daily mortality | `engine/livestock-reserves.ts#dailyMortality` | source-verified | pass |

## Complete trace
- **Public tool/schema**: `get_herd_status` / `get_welfare_report`.
- **Registration/availability**: Read tools.
- **Handler**: No synchronous handler.
- **Engine mutation**: Reserve/condition/mortality fields mutated by `advanceHerdForTick`.
- **Scheduler/Night caller**: Night tick applies terms after hazard exposure.
- **Persisted state/invariants**: Persistence across ticks verified by tick structure.
- **Observation/alert**: Visible in welfare report before head loss.
- **Ledger/NAV settlement**: Mortality reduces herd value at settlement.
- **Exact symbols/evidence**: Source-verified.

## Gate assessment
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias), **Reachable** (`availableToolsForState`, prerequisites, phase locks, capacity/cash), **Executed** (dispatcher validation/normalization → handler → engine; scheduler/Night callers live), **Effective** (persisted truth, not caller labels, consumed by dependents and every sale outlet), **Observable and recoverable** (status/alerts name the next enabling tool; rejections non-destructive), **Settled and durable** (ledger/NAV post once; invariants survive tick/phase/year), **Repeatable and economical** (second cycle works; technical support reported separately from economic viability).

- **Gate result for this stage**: Effective pass for reserve/condition/mortality consumers.

## Findings
No open findings in this stage; F2 affects exposure but not the persistence path. Source-verified.
