# Stage 2: Bulk tiers and purchase — fuel-logistics farmer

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
| refuel yard + machine branches | `tools/registry/machinery-logistics.ts:519, :668` | source-verified | pass |
| 500/1000 L tiers + delivery fee | `engine/fuel-pricing.ts, scheduler/index.ts:1602` | source-verified | pass |
| catalog/macro/shock quote; caller price rejected | `engine/machinery.ts:1152-1164` | source-verified | pass |
| rationing applies to refuel | `machinery-logistics.ts (no caller)` | source-verified | fail — F2 |

## Complete trace
- **Public tools**: `refuel` (no `machineId` = yard order; with `machineId` = pump fill) and `order_input` for diesel.
- **Handler**: integer litres, tiers, shock quote; yard path bypasses rationing (F2).
- **Evidence**: source-verified.

## Gate assessment
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias/alternative, no shadow registration) · **Reachable** (`availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity/inventory/cash/certifications) · **Executed** (dispatcher validation/normalization → real handler → engine mutation → scheduler/Night; idempotency) · **Effective** (intended variable changes; dependent reads and settlement consume persisted truth, not caller labels) · **Observable and recoverable** (status/alerts/deadlines name the next enabling tool; rejections specific and non-destructive) · **Settled and durable** (cash/receivables/inventory/NAV post once; invariants survive tick/phase/year boundary) · **Repeatable and economical** (second cycle works; guard paths fail safely; technical support reported separately from economic viability).

- **Gate result for this stage**: Effective fails on rationing bypass (F2).

## Findings
F2 (Medium).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) F2 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER`, `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT`.
Changed files: `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/power-system.ts`, `src/farmbench/tools/registry/machinery-logistics.ts`, `src/farmbench/engine/finance-system.ts`. Historical stage analysis above is retained; no runtime probe was run.
