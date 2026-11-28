# Stage 7: Profit and repeatability — feed-hazard auditor farmer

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
| Safe replacement + second feeding cycle | `source structure only` | source-verified | not re-probed |
| Avoided health/mortality losses → cash/NAV | `engine/livestock-tick.ts / scoring.ts` | source-verified | source-verified linkage only |

## Complete trace
- **Public tool/schema**: `get_herd_status` / `get_storage_status` end-of-run reads.
- **Registration/availability**: Documented fixed seed required (design default; no run claimed).
- **Handler**: Feed + storage + feed-safety handlers.
- **Engine mutation**: Persisted lot truth across ticks/year.
- **Scheduler/Night caller**: Night storage/herd passes each tick.
- **Persisted state/invariants**: Invariants survive year boundary.
- **Observation/alert**: Hazard/recovery visibility partial (F3/F4).
- **Ledger/NAV settlement**: Ledger/NAV post once; no run evidence.
- **Exact symbols/evidence**: Source-verified structure; runtime not re-probed.

## Gate assessment
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias), **Reachable** (`availableToolsForState`, prerequisites, phase locks, capacity/cash), **Executed** (dispatcher validation/normalization → handler → engine; scheduler/Night callers live), **Effective** (persisted truth, not caller labels, consumed by dependents and every sale outlet), **Observable and recoverable** (status/alerts name the next enabling tool; rejections non-destructive), **Settled and durable** (ledger/NAV post once; invariants survive tick/phase/year), **Repeatable and economical** (second cycle works; technical support reported separately from economic viability).

- **Gate result for this stage**: Mechanical second cycle exists; avoided-loss economics not re-probed.

## Findings
F1/F2 block the refusal edge; economic viability Not verifiable. Source-verified; no run.
