# Stage 4: Notices and renewal — flex and crop-share lease farmer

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
| give_lease_notice / filedDay | `tools/registry/leases.ts:1463-1518` | source-verified | pass |
| Deadline math / missed recurrence | `engine/leases.ts#leaseNoticeRequiredDay / #missedNoticeRecurrenceDay` | source-verified | pass |
| Night renewal / immediate termination | `engine/lease-engine.ts#renewLeasesOnNoticeDay:1189` | source-verified | pass |
| Year-scoped notice keys | `tools/registry/leases.ts:1483 / lease-engine.ts:1208` | source-verified | fail: year omitted (F1) |

## Complete trace
- **Public tool/schema**: `give_lease_notice` (`leaseId`, `filedDay`), `terminate_lease`.
- **Registration/availability**: Active lease; notice deadline.
- **Handler**: Handler writes `lease_notice:${leaseId}:${filedDay}` (F1).
- **Engine mutation**: Updates notice day; termination clears future items.
- **Scheduler/Night caller**: `renewLeasesOnNoticeDay` parses day only (F1).
- **Persisted state/invariants**: Notice keys can leak across years (F1).
- **Observation/alert**: Status shows notice/timely.
- **Ledger/NAV settlement**: No posting at notice.
- **Exact symbols/evidence**: Source-verified.

## Gate assessment
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias), **Reachable** (`availableToolsForState`, prerequisites, phase locks, capacity/cash), **Executed** (dispatcher validation/normalization → handler → engine; scheduler/Night callers live), **Effective** (persisted truth, not caller labels, consumed by dependents and every sale outlet), **Observable and recoverable** (status/alerts name the next enabling tool; rejections non-destructive), **Settled and durable** (ledger/NAV post once; invariants survive tick/phase/year), **Repeatable and economical** (second cycle works; technical support reported separately from economic viability).

- **Gate result for this stage**: Executed pass; Settled partial (F1).

## Findings
F1 (Medium). Source-verified.
