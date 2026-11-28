# Stage 3: Follow-ups — labour-compliance farmer

Evidence class policy (re-run 2026-11-28, current `src/` at `b22a8a34`):
- **source-verified** — traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **committed-artifact** — a prior dated report (2026-11-27); a lead only, not proof that today's source behaves identically.
- **runtime-probed** — a fixed-seed public-dispatcher execution; none was authorized or run, so runtime behavior is **not re-probed**.
- **historical** — a prior-audit claim not re-established against current source.

Design context: 365-day horizon, four-phase day clock. Seed/ruleset/opening scenario/horizon are recorded where the design documents them, but **no run evidence is claimed**. `bun test`, the full check chain, and live model providers were not run. A source-only audit can establish a defect or an arithmetic impossibility; it cannot establish runtime success or one-seed profitability. Prior `agent-readiness*/` / `code-quality*/` reports were consulted only after current findings were formed.

## Verdict
Technical support: **Not functional**.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| advanceLabourComplianceNight live caller | `engine/labor-system.ts#runNightDomainPasses` | source-verified | pass |
| Bounded once-per-year follow-up / penalizedYears | `engine/labour-compliance.ts:360-411` | source-verified | pass |
| Unfiled charged once | `labour-compliance.ts:396-411 vs finance/payroll-night.ts:31-70` | source-verified | fail: twice (F1) |

## Complete trace
- **Public tool/schema**: No new tool; Night passes.
- **Registration/availability**: Requirement unfiled at deadline.
- **Handler**: No synchronous handler.
- **Engine mutation**: `advanceLabourComplianceNight` charges full compliance penalty; `payrollPenaltyNight` charges follow-up using a different marker.
- **Scheduler/Night caller**: Both run in `runNightDomainPasses` / finance Night.
- **Persisted state/invariants**: Dedup authorities differ (`penalizedYears` vs `labour_filing_unfiled` marker).
- **Observation/alert**: Notices posted by both passes.
- **Ledger/NAV settlement**: Two `fines`/`cash` lines for one miss (F1).
- **Exact symbols/evidence**: Source-verified.

## Gate assessment
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias), **Reachable** (`availableToolsForState`, prerequisites, phase locks, capacity/cash), **Executed** (dispatcher validation/normalization → handler → engine; scheduler/Night callers live), **Effective** (persisted truth, not caller labels, consumed by dependents and every sale outlet), **Observable and recoverable** (status/alerts name the next enabling tool; rejections non-destructive), **Settled and durable** (ledger/NAV post once; invariants survive tick/phase/year), **Repeatable and economical** (second cycle works; technical support reported separately from economic viability).

- **Gate result for this stage**: Settled fails — double charge across two Night passes (F1).

## Findings
F1 (High). Source-verified.
