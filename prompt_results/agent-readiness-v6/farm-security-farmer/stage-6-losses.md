# Stage 6: Losses — farm-security farmer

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
| theft event generation + timing | `engine/events.ts, transfers-night.ts:155-166` | source-verified | pass |
| severity × deterrence scaling | `transfers-night.ts:166-174` | source-verified | pass |
| cash cap + once-only posting | `transfers-night.ts:175-197` | source-verified | fail — F3 |
| invariants after loss | `engine/state/invariants.ts` | source-verified | pass |

## Complete trace
- **Night caller**: `theftNight` consumes events with `startTick===clock.ticks`, scales by deterrence (without site — F1), caps by cash, posts `losses`/`cash`.
- **Settlement gap**: unpaid portion has no receivable/payable (F3).
- **Evidence**: source-verified; runtime not re-probed.

## Gate assessment
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias/alternative, no shadow registration) · **Reachable** (`availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity/inventory/cash/certifications) · **Executed** (dispatcher validation/normalization → real handler → engine mutation → scheduler/Night; idempotency) · **Effective** (intended variable changes; dependent reads and settlement consume persisted truth, not caller labels) · **Observable and recoverable** (status/alerts/deadlines name the next enabling tool; rejections specific and non-destructive) · **Settled and durable** (cash/receivables/inventory/NAV post once; invariants survive tick/phase/year boundary) · **Repeatable and economical** (second cycle works; guard paths fail safely; technical support reported separately from economic viability).

- **Gate result for this stage**: Settled fails on cash-capped loss without liability (F3); Effective fails on site scope (F1).

## Findings
F1 (Medium), F3 (Medium).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) F1, F3 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/events.ts#activeHazardCount`, `src/farmbench/engine/events.ts#compoundLossFactor`.
Changed files: `src/farmbench/engine/farm-security.ts`, `src/farmbench/engine/events.ts`, `src/farmbench/engine/finance-system.ts`, `src/farmbench/tools/registry/farm-security.ts`. Historical stage analysis above is retained; no runtime probe was run.
