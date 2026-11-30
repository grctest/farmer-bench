# Stage 5: Quarantine and replacement — feed-hazard auditor farmer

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
| feedSafetyFollowup handler | `registry-livestock-followups.ts:1185` | source-verified | pass |
| Provider schema exposes sub-action | `tools/input-schema-fallbacks.ts` | source-verified | fail — F3 |
| Safe-lot replacement via feed | `registry-livestock.ts#manageLivestock` | source-verified | pass |
| manage_storage dry/aerate | `tools/registry/storage.ts` | source-verified | pass |

## Complete trace
- **Public recovery**: sample/hold/release/dispose via `manage_feed_safety` (followups handler), safe-lot refeed, `mix_tmr` reformulation, and `manage_storage action=dry|aerate`.
- **Dispatch**: action parsed from `feedSafetyAction`; callable only because validation is permissive, not because the exported schema admits it (F3).
- **Physical hold**: implemented in the followups handler; a notice alone is not treated as a hold.
- **Evidence**: source-verified.

## Gate assessment
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias/alternative, no shadow registration) · **Reachable** (`availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity/inventory/cash/certifications) · **Executed** (dispatcher validation/normalization → real handler → engine mutation → scheduler/Night; idempotency) · **Effective** (intended variable changes; dependent reads and settlement consume persisted truth, not caller labels) · **Observable and recoverable** (status/alerts/deadlines name the next enabling tool; rejections specific and non-destructive) · **Settled and durable** (cash/receivables/inventory/NAV post once; invariants survive tick/phase/year boundary) · **Repeatable and economical** (second cycle works; guard paths fail safely; technical support reported separately from economic viability).

- **Gate result for this stage**: Executable/Effective pass; Exposed fails on schema parity (F3).

## Findings
F3 (Medium).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) F3 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/livestock-nutrition.ts#assessCopperRisk`, `src/farmbench/engine/events.ts#activeHazardCount`.
Changed files: `src/farmbench/engine/livestock-nutrition.ts`, `src/farmbench/engine/events.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`. Historical stage analysis above is retained; no runtime probe was run.
