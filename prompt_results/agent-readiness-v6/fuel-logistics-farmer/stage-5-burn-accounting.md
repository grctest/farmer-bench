# Stage 5: Burn accounting — fuel-logistics farmer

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
| Work-order hours → machine burn | `engine/machinery.ts#machineFuelBurnL` | source-verified | pass |
| Terrain/calibration + weight uplift | `engine/machinery.ts#machineWeightFuelUpliftPct:1048` | source-verified | pass |
| Reserve draw / dry-order pause | `engine/machinery.ts#fuelBurnAgainstReserve:1221` | source-verified | pass |
| Burn price authority parity | `engine/scheduler/index.ts:1711` | source-verified | fail (F1) |

## Complete trace
- **Public tool/schema**: No new tool; scheduler/machinery system.
- **Registration/availability**: Work orders with machine hours.
- **Handler**: No synchronous handler.
- **Engine mutation**: `postWorkOrderCosts` debits burn at local price; reserve draw.
- **Scheduler/Night caller**: Machinery Night pass.
- **Persisted state/invariants**: Machines without `fuelTankL` cannot silently evade (structural).
- **Observation/alert**: Low-fuel observation published.
- **Ledger/NAV settlement**: Ledger cost posted; price divergence (F1).
- **Exact symbols/evidence**: Source-verified.

## Gate assessment
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias), **Reachable** (`availableToolsForState`, prerequisites, phase locks, capacity/cash), **Executed** (dispatcher validation/normalization → handler → engine; scheduler/Night callers live), **Effective** (persisted truth, not caller labels, consumed by dependents and every sale outlet), **Observable and recoverable** (status/alerts name the next enabling tool; rejections non-destructive), **Settled and durable** (ledger/NAV post once; invariants survive tick/phase/year), **Repeatable and economical** (second cycle works; technical support reported separately from economic viability).

- **Gate result for this stage**: Effective partial (F1/F2).

## Findings
F1 (High), F2 (Medium). Source-verified.
