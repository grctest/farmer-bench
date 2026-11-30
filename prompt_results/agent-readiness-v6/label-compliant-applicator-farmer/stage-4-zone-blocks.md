# Stage 4: Zone blocks — label-compliant applicator farmer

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
| whole-field standard + zoned realism_v1 creation/activation | `registry-work-orders.ts, registry-work-order-activation.ts` | source-verified | pass |
| target-zone validation + per-zone annual-rate state | `work-order-label-checks.ts` | source-verified | pass |
| creation/activation legal-mirror parity | `work-order-label-checks.ts` | source-verified | pass |
| ambiguous zone seam resolution | `registry-work-order-zones.ts:66-79` | source-verified | fail — L-04 |

## Complete trace
- **Engine**: zone creation and activation run the same label checks; activation now preflights machine/operator refusals uniformly.
- **Gap**: shared id resolves `field.zones` acres first (L-04).
- **Evidence**: source-verified.

## Gate assessment
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias/alternative, no shadow registration) · **Reachable** (`availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity/inventory/cash/certifications) · **Executed** (dispatcher validation/normalization → real handler → engine mutation → scheduler/Night; idempotency) · **Effective** (intended variable changes; dependent reads and settlement consume persisted truth, not caller labels) · **Observable and recoverable** (status/alerts/deadlines name the next enabling tool; rejections specific and non-destructive) · **Settled and durable** (cash/receivables/inventory/NAV post once; invariants survive tick/phase/year boundary) · **Repeatable and economical** (second cycle works; guard paths fail safely; technical support reported separately from economic viability).

- **Gate result for this stage**: Effective fails on zone-seam ambiguity (L-04).

## Findings
L-04 (Medium).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) L-04 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/application-constraints.ts#applicationConditionsFromGeometry`, `src/farmbench/engine/application-constraints.ts#carryoverPlantBackMet`.
Changed files: `src/farmbench/engine/application-constraints.ts`, `src/farmbench/engine/community.ts`, `src/farmbench/tools/registry-work-order-activation.ts`, `src/farmbench/engine/crop-operations.ts`. Historical stage analysis above is retained; no runtime probe was run.
