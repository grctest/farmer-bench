# Stage 2: Enrollment — conservation-lease farmer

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
| enroll_land_enterprise schema/kinds | `tools/registry/land-enterprises.ts#landEnterpriseToolEntries:19` | source-verified | pass |
| Duplicate enrollment guard | `engine/land-enterprises.ts:163` | source-verified | pass |
| Immediate annual cash posting | `engine/land-enterprises.ts#enrollLandEnterprise` | source-verified | pass |
| Partial-acre cropping stop | `engine/land-enterprises.ts:206-217` | source-verified | fail: only enrolledAcres (F2) |
| Bounded enrollment ids | `engine/land-enterprises.ts:172` | source-verified | partial: array-length (F3) |

## Complete trace
- **Public tool/schema**: `enroll_land_enterprise` with `fieldId`/`field_id`, `kind`, positive acres; operations `M/A/E`.
- **Registration/availability**: Owned field with `enterpriseUse === undefined`; record cap.
- **Handler**: Handler → `enrollLandEnterprise` (`:160+`).
- **Engine mutation**: Sets `enrolledAcres`, `enterpriseUse` only on full enrollment; posts cash.
- **Scheduler/Night caller**: None (synchronous).
- **Persisted state/invariants**: Enrollment state persisted; id from array length (F3).
- **Observation/alert**: Status reflects enrollment.
- **Ledger/NAV settlement**: Annual payment posts once to cash.
- **Exact symbols/evidence**: Source-verified.

## Gate assessment
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias), **Reachable** (`availableToolsForState`, prerequisites, phase locks, capacity/cash), **Executed** (dispatcher validation/normalization → handler → engine; scheduler/Night callers live), **Effective** (persisted truth, not caller labels, consumed by dependents and every sale outlet), **Observable and recoverable** (status/alerts name the next enabling tool; rejections non-destructive), **Settled and durable** (ledger/NAV post once; invariants survive tick/phase/year), **Repeatable and economical** (second cycle works; technical support reported separately from economic viability).

- **Gate result for this stage**: Executed pass; Effective partial (F2), Settled partial (F3).

## Findings
F2 (High), F3 (Medium). Source-verified.
