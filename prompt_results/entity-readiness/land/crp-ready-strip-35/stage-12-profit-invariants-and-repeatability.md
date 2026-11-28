# Stage 12 — Profit, invariants and repeatability (CRP-ready strip 35 (`crp_ready_strip_35`))

**Stage verdict:** Partially functional

## Scope
Reconcile a fixed-seed 365-day ownership path and second-season persistence; report technical vs economic support.

Frame: Re-run source-only audit against CURRENT `src/`. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Evidence classes: **source-verified** (direct read of current `src/` this session), **committed-artifact** (catalog/data/*.json, README/CHANGELOG read from disk — dated evidence, not proof of current runtime), **runtime-probed** (none in this pack), **historical** (prior dated audit folders, CHANGELOG). Fixed frame for orientation only: catalog opening `yearIndex:0, day:1` (`engine/clock.ts:77`), four phases, 365-day horizon. No seed/ruleset evidence was probed, so no runtime success is claimed.

## Claim verification (current source)
- `engine/state/invariants.ts#assertStateInvariants` is live in the tick/phase boundary chain (12 call sites) (source-verified).
- Soil, four-season history, zone histories and tenure persist in state across ticks (source-verified).
- No fixed-seed dispatcher probe was run; profitability is not established and must not be inferred from the scripted reference (`README.md:3-5`, committed-artifact) (source-verified/historical).

## Evidence matrix
| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Invariants live | engine/state/invariants.ts#assertStateInvariants | source-verified | yes |
| 365-day terminal run | none — not re-probed | runtime-probed | not probed |

## Complete trace
`src/farmbench/tools/registry.ts#TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `src/farmbench/runner/dispatcher.ts#invokeToolCore` (`validateToolArgs`/`normalizeToolArgKeys`, idempotency) → domain handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

Stage-specific path: Reconcile a fixed-seed 365-day ownership path and second-season persistence; report technical vs economic support.

## Gate assessment
| Gate | Result | Basis |
|---|---|---|
| Exposed | PASS | source-verified current handler/engine/Night path |
| Reachable | PASS | source-verified current handler/engine/Night path |
| Executed | PASS | source-verified current handler/engine/Night path |
| Effective | PASS | source-verified current handler/engine/Night path |
| Observable/recoverable | PASS | source-verified current handler/engine/Night path |
| Settled/durable | PASS | source-verified current handler/engine/Night path |
| Repeatable/economical | NOT VERIFIED | no runtime probe; economics not established |

## Linked findings
- F-01: Capital gain is inert in the 365-day horizon; the year>=1 revaluation is an unpersisted jump
- F-02: Financed purchase lets the caller pick the down payment with no published LTV or lender gate
- F-04: Field-level rotation quality is live, but per-zone rotation memory is never mirrored into the live penalty

## Conclusion
CRP-ready strip 35 (`crp_ready_strip_35`): Partially functional. Claims are source-verified/committed-artifact only; no dispatcher path was re-probed in this pack.
