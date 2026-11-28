# Stage 7: Profit and repeatability — fuel-logistics farmer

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
| Refill/delivery/burn + dry-tank recovery in 365 days | `source structure only` | source-verified | not re-probed |
| Fuel expense/inventory/prepaid/machinery value | `engine/scoring.ts#scoreFarmRun` | source-verified | source-verified linkage only |

## Complete trace
- **Public tool/schema**: Status reads.
- **Registration/availability**: Documented fixed seed required (design default; no run).
- **Handler**: `refuel` / `order_input` / scheduler.
- **Engine mutation**: Persist across year boundary.
- **Scheduler/Night caller**: Machinery/Night passes.
- **Persisted state/invariants**: Invariants from `invariants.ts:106`.
- **Observation/alert**: Observations live.
- **Ledger/NAV settlement**: Ledger/NAV post once; cash authority drift (F3).
- **Exact symbols/evidence**: Source-verified structure; runtime not re-probed.

## Gate assessment
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias), **Reachable** (`availableToolsForState`, prerequisites, phase locks, capacity/cash), **Executed** (dispatcher validation/normalization → handler → engine; scheduler/Night callers live), **Effective** (persisted truth, not caller labels, consumed by dependents and every sale outlet), **Observable and recoverable** (status/alerts name the next enabling tool; rejections non-destructive), **Settled and durable** (ledger/NAV post once; invariants survive tick/phase/year), **Repeatable and economical** (second cycle works; technical support reported separately from economic viability).

- **Gate result for this stage**: Mechanical cycles exist; fuel-cost economics not re-probed.

## Findings
F1/F3; economic viability Not verifiable. Source-verified; no run.
