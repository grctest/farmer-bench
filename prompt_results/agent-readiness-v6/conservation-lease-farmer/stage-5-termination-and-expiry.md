# Stage 5: Termination and expiry — conservation-lease farmer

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
| terminate_land_enterprise / early clawback | `engine/land-enterprises.ts#terminateLandEnterprise` | source-verified | pass |
| Insufficient-funds rejection | `engine/land-enterprises.ts` | source-verified | pass |
| Field release | `engine/land-enterprises.ts:274-278,329-333` | source-verified | pass |
| Annual expiry sweep | `engine/land-enterprises.ts#sweepExpiredLandEnterprises` | source-verified | pass |

## Complete trace
- **Public tool/schema**: `terminate_land_enterprise` with `enrollmentId`; operations `M/A/E`.
- **Registration/availability**: Active enrollment.
- **Handler**: Handler → `terminateLandEnterprise`.
- **Engine mutation**: Clears `enterpriseUse`/`enrolledAcres`, posts clawback.
- **Scheduler/Night caller**: `sweepExpiredLandEnterprises` at year boundary.
- **Persisted state/invariants**: Id reuse after termination (F3).
- **Observation/alert**: Alert on clawback posted.
- **Ledger/NAV settlement**: Cash-capped clawback (F4).
- **Exact symbols/evidence**: Source-verified.

## Gate assessment
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias), **Reachable** (`availableToolsForState`, prerequisites, phase locks, capacity/cash), **Executed** (dispatcher validation/normalization → handler → engine; scheduler/Night callers live), **Effective** (persisted truth, not caller labels, consumed by dependents and every sale outlet), **Observable and recoverable** (status/alerts name the next enabling tool; rejections non-destructive), **Settled and durable** (ledger/NAV post once; invariants survive tick/phase/year), **Repeatable and economical** (second cycle works; technical support reported separately from economic viability).

- **Gate result for this stage**: Executed pass; Settled partial (F3/F4).

## Findings
F3 (Medium), F4 (Medium). Source-verified.
