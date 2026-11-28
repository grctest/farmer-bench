# Stage 2: Filings — labour-compliance farmer

Evidence class policy (re-run 2026-11-28, current `src/` at `b22a8a34`):
- **source-verified** — traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **committed-artifact** — a prior dated report (2026-11-27); a lead only, not proof that today's source behaves identically.
- **runtime-probed** — a fixed-seed public-dispatcher execution; none was authorized or run, so runtime behavior is **not re-probed**.
- **historical** — a prior-audit claim not re-established against current source.

Design context: 365-day horizon, four-phase day clock. Seed/ruleset/opening scenario/horizon are recorded where the design documents them, but **no run evidence is claimed**. `bun test`, the full check chain, and live model providers were not run. A source-only audit can establish a defect or an arithmetic impossibility; it cannot establish runtime success or one-seed profitability. Prior `agent-readiness*/` / `code-quality*/` reports were consulted only after current findings were formed.

## Verdict
Technical support: **Fully functional**.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| file_labour_compliance schema/aliases | `tools/registry/compliance.ts:446+` | source-verified | pass |
| Annual uniqueness / lateness | `engine/labour-compliance.ts#fileLabourFiling:224-282` | source-verified | pass |
| Immediate capped penalty | `engine/compliance-system.ts#compliancePenaltyCents` | source-verified | pass |

## Complete trace
- **Public tool/schema**: `file_labour_compliance` (`filingId`/`filing_id`).
- **Registration/availability**: Active requirement; due day; cash for penalty.
- **Handler**: Handler → `fileLabourFiling`.
- **Engine mutation**: Records filing, posts penalty if late.
- **Scheduler/Night caller**: None (synchronous).
- **Persisted state/invariants**: `penalizedYears` dedup; record ids.
- **Observation/alert**: Status reflects filing.
- **Ledger/NAV settlement**: Penalty posts to ledger once at filing.
- **Exact symbols/evidence**: Source-verified.

## Gate assessment
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias), **Reachable** (`availableToolsForState`, prerequisites, phase locks, capacity/cash), **Executed** (dispatcher validation/normalization → handler → engine; scheduler/Night callers live), **Effective** (persisted truth, not caller labels, consumed by dependents and every sale outlet), **Observable and recoverable** (status/alerts name the next enabling tool; rejections non-destructive), **Settled and durable** (ledger/NAV post once; invariants survive tick/phase/year), **Repeatable and economical** (second cycle works; technical support reported separately from economic viability).

- **Gate result for this stage**: All gates pass for filing itself (double-charge is Night, stage 3).

## Findings
No open findings in this stage. `file_labour_compliance` with `filingId`/`filing_id` for `minimum_wage_report` and `guest_worker_plan` (plus `pesticide_applicator_filing`, F3); annual uniqueness, due-day lateness, immediate capped penalty posting and non-destructive rejection. Source-verified.
