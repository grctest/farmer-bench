# Stage 6: Scope limits — labour-compliance farmer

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
| Full-working-age assumption disables child-labour duties | `engine/labour-compliance.ts` | source-verified | pass |
| Minimum-wage / guest-worker still on | `engine/labour-compliance.ts#LABOUR_FILING_REQUIREMENTS:51` | source-verified | pass |
| No caller-invented age exemption | `engine/labour-compliance.ts` | source-verified | pass |
| Third applicator filing always on | `engine/labour-compliance.ts:67-72` | source-verified | partial: hidden duty (F3) |

## Complete trace
- **Public tool/schema**: `get_labour_compliance_status` / `file_labour_compliance`.
- **Registration/availability**: Read/file tools.
- **Handler**: No new mutation beyond filings.
- **Engine mutation**: Age assumption is a constant, not caller-supplied.
- **Scheduler/Night caller**: Night duty enforcement.
- **Persisted state/invariants**: Requirements from canonical constant.
- **Observation/alert**: Applicator deadline alert visible (F3).
- **Ledger/NAV settlement**: No posting specific to scope.
- **Exact symbols/evidence**: Source-verified.

## Gate assessment
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias), **Reachable** (`availableToolsForState`, prerequisites, phase locks, capacity/cash), **Executed** (dispatcher validation/normalization → handler → engine; scheduler/Night callers live), **Effective** (persisted truth, not caller labels, consumed by dependents and every sale outlet), **Observable and recoverable** (status/alerts name the next enabling tool; rejections non-destructive), **Settled and durable** (ledger/NAV post once; invariants survive tick/phase/year), **Repeatable and economical** (second cycle works; technical support reported separately from economic viability).

- **Gate result for this stage**: Effective partial (F3).

## Findings
F3 (Low). Source-verified.
