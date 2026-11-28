# Stage 7: Profit and repeatability — farm-security farmer

Evidence class policy (re-run 2026-11-28, current `src/` at `b22a8a34`):
- **source-verified** — traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **committed-artifact** — a prior dated report (2026-11-27); a lead only, not proof that today's source behaves identically.
- **runtime-probed** — a fixed-seed public-dispatcher execution; none was authorized or run, so runtime behavior is **not re-probed**.
- **historical** — a prior-audit claim not re-established against current source.

Design context: 365-day horizon, four-phase day clock. Seed/ruleset/opening scenario/horizon are recorded where the design documents them, but **no run evidence is claimed**. `bun test`, the full check chain, and live model providers were not run. A source-only audit can establish a defect or an arithmetic impossibility; it cannot establish runtime success or one-seed profitability. Prior `agent-readiness*/` / `code-quality*/` reports were consulted only after current findings were formed.

## Verdict
Technical support: **Not verifiable**.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Protected vs unprotected fixed-seed seasons | `n/a — no authorized probe` | source-verified | not re-probed |
| Repeated patrol/alarm cycles | `engine/farm-security.ts` | source-verified | partial: alarm cap (F4) |

## Complete trace
- **Public tool/schema**: Status/observation reads.
- **Registration/availability**: Documented fixed seed required (design default; no run).
- **Handler**: Install/patrol/alarm handlers.
- **Engine mutation**: Persist across ticks/year.
- **Scheduler/Night caller**: Theft Night pass each tick.
- **Persisted state/invariants**: Invariants survive boundary.
- **Observation/alert**: Coverage/alarms visible.
- **Ledger/NAV settlement**: Ledger posts once; NAV liability missing (F3).
- **Exact symbols/evidence**: Source-verified structure; runtime not re-probed.

## Gate assessment
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias), **Reachable** (`availableToolsForState`, prerequisites, phase locks, capacity/cash), **Executed** (dispatcher validation/normalization → handler → engine; scheduler/Night callers live), **Effective** (persisted truth, not caller labels, consumed by dependents and every sale outlet), **Observable and recoverable** (status/alerts name the next enabling tool; rejections non-destructive), **Settled and durable** (ledger/NAV post once; invariants survive tick/phase/year), **Repeatable and economical** (second cycle works; technical support reported separately from economic viability).

- **Gate result for this stage**: Mechanical cycles exist; avoided-loss economics not re-probed.

## Findings
F4/F3/F1; economic viability Not verifiable. Source-verified; no run.
