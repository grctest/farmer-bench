# Stage 5: Crop-share and flex settlement — flex and crop-share lease farmer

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
| Bushels/price/share/input math | `engine/lease-engine.ts#leaseStructureSettlement / #cropShareSettlement` | source-verified | pass |
| Flex trigger/bonus math | `engine/parcel-transfers.ts#flexLeaseRentWithTriggerCents` | source-verified | pass |
| Scheduled settlement ids | `tools/registry/leases.ts:1228` | source-verified | partial: reuse (F2) |
| Scheduled amount vs posted amount | `tools/registry/leases.ts:1276` | source-verified | partial: mismatch (F3) |

## Complete trace
- **Public tool/schema**: `settle_crop_share` (`leaseId`); scheduled `crop_share_settlement` items.
- **Registration/availability**: Active crop-share/flex lease; scheduled item due.
- **Handler**: Handler schedules item; Night `settleDueCropShare` posts split.
- **Engine mutation**: Engine-derived bushels/price/share; caller economics bounded.
- **Scheduler/Night caller**: `settlementSweepsNight` / `leaseRentNight` Night ordering.
- **Persisted state/invariants**: Scheduled ids from array length (F2).
- **Observation/alert**: Status shows scheduled amount (F3).
- **Ledger/NAV settlement**: Split posts once to ledger.
- **Exact symbols/evidence**: Source-verified.

## Gate assessment
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias), **Reachable** (`availableToolsForState`, prerequisites, phase locks, capacity/cash), **Executed** (dispatcher validation/normalization → handler → engine; scheduler/Night callers live), **Effective** (persisted truth, not caller labels, consumed by dependents and every sale outlet), **Observable and recoverable** (status/alerts name the next enabling tool; rejections non-destructive), **Settled and durable** (ledger/NAV post once; invariants survive tick/phase/year), **Repeatable and economical** (second cycle works; technical support reported separately from economic viability).

- **Gate result for this stage**: Effective pass for engine-derived math; Settled partial (F2/F3).

## Findings
F2 (Medium), F3 (Medium). Source-verified.
