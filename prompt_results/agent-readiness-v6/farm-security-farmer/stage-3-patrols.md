# Stage 3: Patrols — farm-security farmer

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
| run_security_patrol paid labour/cash | `engine/farm-security.ts:247-280` | source-verified | pass |
| Seven-day clock | `engine/farm-security.ts:447-452` | source-verified | pass |
| Site scope vs farm-wide | `engine/farm-security.ts:247-280` | source-verified | partial: farm-wide (F1) |

## Complete trace
- **Public tool/schema**: `run_security_patrol` with `siteId`; operations `M/A/E`.
- **Registration/availability**: Real site; cash for wage.
- **Handler**: Handler → `runSecurityPatrol`.
- **Engine mutation**: Writes farm-wide `lastPatrolYearIndex/lastPatrolDay`; wage debit.
- **Scheduler/Night caller**: Deterrence applies global 0.9 factor (F1).
- **Persisted state/invariants**: Repeat within clock still pays (advisory).
- **Observation/alert**: Patrol recency visible in status.
- **Ledger/NAV settlement**: Wage posts to ledger.
- **Exact symbols/evidence**: Source-verified.

## Gate assessment
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias), **Reachable** (`availableToolsForState`, prerequisites, phase locks, capacity/cash), **Executed** (dispatcher validation/normalization → handler → engine; scheduler/Night callers live), **Effective** (persisted truth, not caller labels, consumed by dependents and every sale outlet), **Observable and recoverable** (status/alerts name the next enabling tool; rejections non-destructive), **Settled and durable** (ledger/NAV post once; invariants survive tick/phase/year), **Repeatable and economical** (second cycle works; technical support reported separately from economic viability).

- **Gate result for this stage**: Executed pass; Effective partial (F1).

## Findings
F1 (Medium). Source-verified.
