# Stage 2: Triggering — feed-hazard auditor farmer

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
| assessFeedHazard called | `registry-livestock.ts:545-550` | source-verified | pass |
| Strict refusal on hazard | `registry-livestock.ts:551-570` | source-verified | pass — F1 resolved |
| Assay-derived mold risk | `registry-livestock.ts:528-544` | source-verified | pass — F2 resolved |
| Quarantine sub-action in provider schema | `tools/input-schema-fallbacks.ts (0 hits)` | source-verified | fail — F3 |

## Complete trace
- **Public tool/schema**: `manage_livestock action=feed` with `inventoryLotId`, integer `quantityKg`, `components`, `rationId`, `transitionDays`, `moldRisk`, optional `allowHazard`.
- **Handler**: `registry-livestock.ts:528-570` derives `assayRisk` from `feedSafetyAssay(lot)`, computes `moldRisk` as max(assay, caller), and refuses with `FEED_HAZARD_REFUSED` (unchanged state) unless `allowHazard===true`.
- **Engine mutation**: after the refusal gate, debits component lots, credits `feedReserveKg/ValueCents`, applies `hazard.healthPenalty`, and zeroes dairy `productUnits` on `MYCOTOXIN_RISK`.
- **Night caller**: `engine/livestock-tick.ts#advanceHerdForTick` downgrades persisted active lots.
- **Evidence**: source-verified; runtime not re-probed.

## Gate assessment
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias/alternative, no shadow registration) · **Reachable** (`availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity/inventory/cash/certifications) · **Executed** (dispatcher validation/normalization → real handler → engine mutation → scheduler/Night; idempotency) · **Effective** (intended variable changes; dependent reads and settlement consume persisted truth, not caller labels) · **Observable and recoverable** (status/alerts/deadlines name the next enabling tool; rejections specific and non-destructive) · **Settled and durable** (cash/receivables/inventory/NAV post once; invariants survive tick/phase/year boundary) · **Repeatable and economical** (second cycle works; guard paths fail safely; technical support reported separately from economic viability).

- **Gate result for this stage**: Executable and now refuses primary hazards; Exposed fails because the provider schema still omits `feedSafetyAction` (F3).

## Findings
F3 (Medium). F1 and F2 resolved at this re-run.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) F3 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/livestock-nutrition.ts#assessCopperRisk`, `src/farmbench/engine/events.ts#activeHazardCount`.
Changed files: `src/farmbench/engine/livestock-nutrition.ts`, `src/farmbench/engine/events.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`. Historical stage analysis above is retained; no runtime probe was run.
