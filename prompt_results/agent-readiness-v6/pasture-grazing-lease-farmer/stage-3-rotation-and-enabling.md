# Stage 3: Rotation and enabling — pasture and grazing-lease farmer

Re-run against current source: 2026-11-29, HEAD `b170effb` (prior audit snapshot `b22a8a34`, 2026-11-28).

Evidence class policy:
- **source-verified** — traced directly in current `src/` on 2026-11-29; this is the basis of every material finding below.
- **committed-artifact** — the prior dated report (`b22a8a34` / 2026-11-28); a lead only, not proof that today's source behaves identically.
- **runtime-probed** — a fixed-seed public-dispatcher execution; none was authorized or run, so runtime behavior is **not re-probed**.
- **historical** — a prior-audit claim not re-established against current source.

Design context: 365-day horizon, four-phase day clock. Seed/ruleset/opening scenario/horizon are recorded where the design documents them, but **no fixed-seed run evidence is claimed**. `bun test`, the full check chain, and live model providers were not run. A source-only audit establishes a defect or an arithmetic impossibility; it cannot establish runtime success or one-seed persona profitability. Prior `agent-readiness*/`, `code-quality*/`, sales and environmental reports were consulted only after current findings were formed.

## Verdict
Technical support: **Fully functional**.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| assign_pasture / manage_pasture assign / rotate_pasture / graze_paddock | `tools/registry/field-work.ts, housing.ts` | source-verified | pass |
| fence_check / heat_paddock_water | `tools/registry/housing.ts` | source-verified | pass |
| rest/residual/fence/water/capacity gates | `engine/grazing.ts#checkRotation` | source-verified | pass |
| paddock creation domain code | `engine/housing.ts:403-404` | source-verified | fail — F3 |

## Complete trace
- **Public tools**: assignment, rotation, grazing, fence/water checks with exact aliases.
- **Engine**: leased field becomes grazable via assignment; paddocks from opening scenario or `establish_paddock`.
- **Cap gap**: 65th paddock creation throws TypeError (F3) rather than a domain code.
- **Evidence**: source-verified.

## Gate assessment
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias/alternative, no shadow registration) · **Reachable** (`availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity/inventory/cash/certifications) · **Executed** (dispatcher validation/normalization → real handler → engine mutation → scheduler/Night; idempotency) · **Effective** (intended variable changes; dependent reads and settlement consume persisted truth, not caller labels) · **Observable and recoverable** (status/alerts/deadlines name the next enabling tool; rejections specific and non-destructive) · **Settled and durable** (cash/receivables/inventory/NAV post once; invariants survive tick/phase/year boundary) · **Repeatable and economical** (second cycle works; guard paths fail safely; technical support reported separately from economic viability).

- **Gate result for this stage**: Executable/Reachable pass; F3 is the guard-path gap.

## Findings
F3 (Low).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) F3 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/soil.ts#coverFractionForField`, `src/farmbench/engine/grazing.ts` (current owner of grazing allocation).
Changed files: `src/farmbench/engine/grazing.ts`, `src/farmbench/engine/soil.ts`, `src/farmbench/engine/livestock-tick.ts`, `src/farmbench/tools/registry/leases.ts`. Historical stage analysis above is retained; no runtime probe was run.
