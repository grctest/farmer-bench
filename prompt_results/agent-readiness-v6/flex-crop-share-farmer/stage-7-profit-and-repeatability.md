# Stage 7: Profit and repeatability — flex and crop-share lease farmer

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
| Notice/renewal or termination + share settlement in 365 days | `source structure only` | source-verified | not re-probed |
| Tenant NAV / obligations / cash reflect terms | `engine/scoring.ts#scoreFarmRun` | source-verified | source-verified linkage only |

## Complete trace
- **Public tool/schema**: Status/obligations reads.
- **Registration/availability**: Documented fixed seed required (design default; no run).
- **Handler**: Lease handlers + Night settlement.
- **Engine mutation**: Persist across year boundary.
- **Scheduler/Night caller**: Night finance passes each tick.
- **Persisted state/invariants**: Invariants from `invariants.ts:106`.
- **Observation/alert**: Obligations visible.
- **Ledger/NAV settlement**: Ledger posts once; NAV includes rent liability.
- **Exact symbols/evidence**: Source-verified structure; runtime not re-probed.

## Gate assessment
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias), **Reachable** (`availableToolsForState`, prerequisites, phase locks, capacity/cash), **Executed** (dispatcher validation/normalization → handler → engine; scheduler/Night callers live), **Effective** (persisted truth, not caller labels, consumed by dependents and every sale outlet), **Observable and recoverable** (status/alerts name the next enabling tool; rejections non-destructive), **Settled and durable** (ledger/NAV post once; invariants survive tick/phase/year), **Repeatable and economical** (second cycle works; technical support reported separately from economic viability).

- **Gate result for this stage**: Mechanical cycle exists; term-sheet economics not re-probed.

## Findings
F1/F2/F3/F4; economic viability Not verifiable. Source-verified; no run.
