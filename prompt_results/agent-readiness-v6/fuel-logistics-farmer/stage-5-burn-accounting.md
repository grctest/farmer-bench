# Stage 5: Burn accounting — fuel-logistics farmer

Re-run against current source: 2026-11-29, HEAD `b170effb` (prior audit snapshot `b22a8a34`, 2026-11-28).

Evidence class policy:
- **source-verified** — traced directly in current `src/` on 2026-11-29; this is the basis of every material finding below.
- **committed-artifact** — the prior dated report (`b22a8a34` / 2026-11-28); a lead only, not proof that today's source behaves identically.
- **runtime-probed** — a fixed-seed public-dispatcher execution; none was authorized or run, so runtime behavior is **not re-probed**.
- **historical** — a prior-audit claim not re-established against current source.

Design context: 365-day horizon, four-phase day clock. Seed/ruleset/opening scenario/horizon are recorded where the design documents them, but **no fixed-seed run evidence is claimed**. `bun test`, the full check chain, and live model providers were not run. A source-only audit establishes a defect or an arithmetic impossibility; it cannot establish runtime success or one-seed persona profitability. Prior `agent-readiness*/`, `code-quality*/`, sales and environmental reports were consulted only after current findings were formed.

## Verdict
Technical support: **Partially functional**.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| work-order hours → machine burn | `engine/scheduler/index.ts:1715-1735` | source-verified | pass |
| terrain/calibration + weight uplift | `engine/machinery.ts` | source-verified | pass |
| burn vs purchase price parity | `scheduler/index.ts:1724` | source-verified | fail — F1 |
| machines without fuelTankL cannot evade regime | `scheduler/index.ts:1727-1735` | source-verified | pass |

## Complete trace
- **Night/Scheduler**: `postWorkOrderCosts` consumes work-order hours, applies burn and weight uplift, pauses dry orders.
- **Price**: regime burn still uses the constant basis (F1); shared `deliveredFuelPriceCentsPerL` covers only the fallback.
- **Evidence**: source-verified.

## Gate assessment
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias/alternative, no shadow registration) · **Reachable** (`availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity/inventory/cash/certifications) · **Executed** (dispatcher validation/normalization → real handler → engine mutation → scheduler/Night; idempotency) · **Effective** (intended variable changes; dependent reads and settlement consume persisted truth, not caller labels) · **Observable and recoverable** (status/alerts/deadlines name the next enabling tool; rejections specific and non-destructive) · **Settled and durable** (cash/receivables/inventory/NAV post once; invariants survive tick/phase/year boundary) · **Repeatable and economical** (second cycle works; guard paths fail safely; technical support reported separately from economic viability).

- **Gate result for this stage**: Effective fails on price-authority divergence (F1).

## Findings
F1 (High, partially mitigated).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) F1 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER`, `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT`.
Changed files: `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/power-system.ts`, `src/farmbench/tools/registry/machinery-logistics.ts`, `src/farmbench/engine/finance-system.ts`. Historical stage analysis above is retained; no runtime probe was run.
