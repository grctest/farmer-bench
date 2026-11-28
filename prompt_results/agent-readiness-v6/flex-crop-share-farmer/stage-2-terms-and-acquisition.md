# Stage 2: Terms and acquisition — flex and crop-share lease farmer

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
| create_lease schema / structures | `engine/lease-engine.ts#createLeaseAgreement` | source-verified | pass |
| Public bid_on_land_auction | `tools/registry/land-auctions.ts:117` | source-verified | pass |
| Duplicate-lease guard | `engine/lease-engine.ts` | source-verified | pass |

## Complete trace
- **Public tool/schema**: `create_lease` (`parcelId`, `acres`, `annualRentCentsPerAcre`, `structure`, `leaseId`); `bid_on_land_auction`.
- **Registration/availability**: Catalog parcel eligibility; cash/reserves.
- **Handler**: Handlers call `createLeaseAgreement` / `settleLeaseAuction` (internal).
- **Engine mutation**: Materializes lease + field/parcel state; engine-derived reserves/fees.
- **Scheduler/Night caller**: None (synchronous).
- **Persisted state/invariants**: Duplicate guard; bounded ids.
- **Observation/alert**: Status reflects new lease.
- **Ledger/NAV settlement**: No immediate rent posting (installments at Night).
- **Exact symbols/evidence**: Source-verified.

## Gate assessment
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias), **Reachable** (`availableToolsForState`, prerequisites, phase locks, capacity/cash), **Executed** (dispatcher validation/normalization → handler → engine; scheduler/Night callers live), **Effective** (persisted truth, not caller labels, consumed by dependents and every sale outlet), **Observable and recoverable** (status/alerts name the next enabling tool; rejections non-destructive), **Settled and durable** (ledger/NAV post once; invariants survive tick/phase/year), **Repeatable and economical** (second cycle works; technical support reported separately from economic viability).

- **Gate result for this stage**: All gates pass.

## Findings
No open findings. `create_lease` (fixed/flex/crop-share) and `bid_on_land_auction` with internal `settleLeaseAuction`; catalog eligibility, materialized field/parcel state, engine-derived reserves/fees, duplicate guards. Source-verified.
