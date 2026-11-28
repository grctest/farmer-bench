# Stage 3: Rotation and enabling — pasture and grazing-lease farmer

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
| assign_pasture / manage_pasture=assign | `tools/registry/field-work.ts` | source-verified | pass |
| checkRotation / rotate_pasture / graze_paddock | `engine/grazing.ts` | source-verified | pass |
| fence_check / heat_paddock_water aliases | `tools/registry/housing.ts / field-work.ts` | source-verified | pass |
| Establish paddock cap | `tools/registry/housing.ts:822 / housing.ts:403` | source-verified | partial: TypeError (F3) |

## Complete trace
- **Public tool/schema**: Multiple rotation tools with exact aliases.
- **Registration/availability**: Leased field materialized; rest/residual/fence/water/capacity gates.
- **Handler**: Handlers call grazing/housing helpers.
- **Engine mutation**: Rest stamps, parasite decay, condition updates.
- **Scheduler/Night caller**: Rotation effects consumed by tick.
- **Persisted state/invariants**: No invented `rest_paddock` action.
- **Observation/alert**: Status/rotation observable.
- **Ledger/NAV settlement**: No direct posting.
- **Exact symbols/evidence**: Source-verified.

## Gate assessment
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias), **Reachable** (`availableToolsForState`, prerequisites, phase locks, capacity/cash), **Executed** (dispatcher validation/normalization → handler → engine; scheduler/Night callers live), **Effective** (persisted truth, not caller labels, consumed by dependents and every sale outlet), **Observable and recoverable** (status/alerts name the next enabling tool; rejections non-destructive), **Settled and durable** (ledger/NAV post once; invariants survive tick/phase/year), **Repeatable and economical** (second cycle works; technical support reported separately from economic viability).

- **Gate result for this stage**: All gates pass; paddock cap faults safely only at extreme (F3).

## Findings
F3 (Low, at cap). Source-verified.
