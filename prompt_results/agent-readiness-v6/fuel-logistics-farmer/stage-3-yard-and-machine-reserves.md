# Stage 3: Yard and machine reserves — fuel-logistics farmer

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
| 2,000 L yard capacity + incoming | `engine/machinery.ts:1115 / machinery-logistics.ts:990-1010` | source-verified | pass |
| 5 L machine unreachable reserve | `engine/machinery.ts#FUEL_TANK_RESERVE_L:1121` | source-verified | pass |
| TANK_FULL / TANK_CAPACITY rejection | `tools/registry/machinery-logistics.ts:396,674` | source-verified | pass |
| Yard reserve floor | `tools/registry/machinery-logistics.ts` | source-verified | absent (F4) |

## Complete trace
- **Public tool/schema**: `refuel` branches.
- **Registration/availability**: M/A/E; capacity checks.
- **Handler**: Handler → `orderYardFuel` / refuelTank.
- **Engine mutation**: Capacity/reserve arithmetic.
- **Scheduler/Night caller**: Delivery order.
- **Persisted state/invariants**: Bounded ids.
- **Observation/alert**: Status shows on-hand/incoming.
- **Ledger/NAV settlement**: No posting at capacity rejection.
- **Exact symbols/evidence**: Source-verified.

## Gate assessment
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias), **Reachable** (`availableToolsForState`, prerequisites, phase locks, capacity/cash), **Executed** (dispatcher validation/normalization → handler → engine; scheduler/Night callers live), **Effective** (persisted truth, not caller labels, consumed by dependents and every sale outlet), **Observable and recoverable** (status/alerts name the next enabling tool; rejections non-destructive), **Settled and durable** (ledger/NAV post once; invariants survive tick/phase/year), **Repeatable and economical** (second cycle works; technical support reported separately from economic viability).

- **Gate result for this stage**: Executed pass; Effective partial (F4).

## Findings
F4 (Low). Source-verified.
