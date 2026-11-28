# Stage 4: Notices and duties — conservation-lease farmer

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
| honour_land_enterprise_duty schema | `tools/registry/land-enterprises.ts:19` | source-verified | pass |
| One-time acknowledgement / due-day | `engine/land-enterprises.ts:371` | source-verified | pass |
| Night breach detection | `engine/land-enterprises.ts:431-438` | source-verified | pass |
| Clawback posting / receivable | `engine/land-enterprises.ts:440-448` | source-verified | partial: cash-capped (F4) |

## Complete trace
- **Public tool/schema**: `honour_land_enterprise_duty` with `enrollmentId`, `dutyCode`.
- **Registration/availability**: Active enrollment, due day.
- **Handler**: Handler calls `honourLandEnterpriseDuty`.
- **Engine mutation**: Sets `acknowledgedDay`.
- **Scheduler/Night caller**: `advanceLandEnterpriseNight` detects breach and posts clawback.
- **Persisted state/invariants**: Breach notices bounded; clawback capped by cash (F4).
- **Observation/alert**: Alerts name duty code.
- **Ledger/NAV settlement**: Cash debit posts; unpaid portion not receivable (F4).
- **Exact symbols/evidence**: Source-verified.

## Gate assessment
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias), **Reachable** (`availableToolsForState`, prerequisites, phase locks, capacity/cash), **Executed** (dispatcher validation/normalization → handler → engine; scheduler/Night callers live), **Effective** (persisted truth, not caller labels, consumed by dependents and every sale outlet), **Observable and recoverable** (status/alerts name the next enabling tool; rejections non-destructive), **Settled and durable** (ledger/NAV post once; invariants survive tick/phase/year), **Repeatable and economical** (second cycle works; technical support reported separately from economic viability).

- **Gate result for this stage**: Executed/Observable pass; Settled partial (F4).

## Findings
F4 (Medium) applies at breach settlement; F3 at notice ids. Source-verified.
