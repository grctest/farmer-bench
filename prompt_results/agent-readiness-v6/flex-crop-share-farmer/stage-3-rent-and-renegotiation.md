# Stage 3: Rent and renegotiation — flex and crop-share lease farmer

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
| request_rent_renegotiation / decide | `tools/registry/land-auctions.ts:117` | source-verified | pass |
| Day-1/day-215 installments | `engine/lease-engine.ts#payableLeaseInstallmentCents` | source-verified | pass |
| Flex/crop-share excluded from ordinary rent | `engine/finance/obligations-night.ts:294` | source-verified | pass |
| Shortfall receivable | `engine/finance/obligations-night.ts:299-352` | source-verified | fail: full rent posted (F4) |

## Complete trace
- **Public tool/schema**: `request_rent_renegotiation` / `decide_rent_renegotiation`.
- **Registration/availability**: Active lease; trigger conditions.
- **Handler**: Handlers call `renegotiateLeaseRent`; Night `leaseRentNight`.
- **Engine mutation**: Syncs parcel rent; improvement compensation.
- **Scheduler/Night caller**: `leaseRentNight` at day 1/215.
- **Persisted state/invariants**: Reputation docked once; shortfall no receivable (F4).
- **Observation/alert**: Obligations visible in status.
- **Ledger/NAV settlement**: Full installment posted even on shortfall (F4).
- **Exact symbols/evidence**: Source-verified.

## Gate assessment
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias), **Reachable** (`availableToolsForState`, prerequisites, phase locks, capacity/cash), **Executed** (dispatcher validation/normalization → handler → engine; scheduler/Night callers live), **Effective** (persisted truth, not caller labels, consumed by dependents and every sale outlet), **Observable and recoverable** (status/alerts name the next enabling tool; rejections non-destructive), **Settled and durable** (ledger/NAV post once; invariants survive tick/phase/year), **Repeatable and economical** (second cycle works; technical support reported separately from economic viability).

- **Gate result for this stage**: Executed pass; Settled partial (F4).

## Findings
F4 (Medium). Source-verified.
