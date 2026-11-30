# Stage 7: Profit and repeatability — label-compliant applicator farmer

Re-run against current source: 2026-11-29, HEAD `b170effb` (prior audit snapshot `b22a8a34`, 2026-11-28).

Evidence class policy:
- **source-verified** — traced directly in current `src/` on 2026-11-29; this is the basis of every material finding below.
- **committed-artifact** — the prior dated report (`b22a8a34` / 2026-11-28); a lead only, not proof that today's source behaves identically.
- **runtime-probed** — a fixed-seed public-dispatcher execution; none was authorized or run, so runtime behavior is **not re-probed**.
- **historical** — a prior-audit claim not re-established against current source.

Design context: 365-day horizon, four-phase day clock. Seed/ruleset/opening scenario/horizon are recorded where the design documents them, but **no fixed-seed run evidence is claimed**. `bun test`, the full check chain, and live model providers were not run. A source-only audit establishes a defect or an arithmetic impossibility; it cannot establish runtime success or one-seed persona profitability. Prior `agent-readiness*/`, `code-quality*/`, sales and environmental reports were consulted only after current findings were formed.

## Verdict
Technical support: **Not verifiable**.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| legal/rejected cycles + recovery/rebooking | `work-order-label-checks.ts, registry-work-orders.ts` | source-verified | structurally present |
| mode rotation within horizon | `engine/application-constraints.ts#resistanceFactorAfterSpray` | source-verified | pass |
| label discipline changes yield/cost/standing/penalties | `crop-interventions.ts, community.ts, ledger.ts` | source-verified | partial — L-02/L-04 |
| 365-day terminal state | `n/a` | not re-probed | not claimed |

## Complete trace
- Technical support for legal/rejected cycles and a second mode rotation is source-verified.
- Economic viability needs a fixed-seed season; none was run.
- Evidence: source-verified for structure; economics **Not verifiable**.

## Gate assessment
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias/alternative, no shadow registration) · **Reachable** (`availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity/inventory/cash/certifications) · **Executed** (dispatcher validation/normalization → real handler → engine mutation → scheduler/Night; idempotency) · **Effective** (intended variable changes; dependent reads and settlement consume persisted truth, not caller labels) · **Observable and recoverable** (status/alerts/deadlines name the next enabling tool; rejections specific and non-destructive) · **Settled and durable** (cash/receivables/inventory/NAV post once; invariants survive tick/phase/year boundary) · **Repeatable and economical** (second cycle works; guard paths fail safely; technical support reported separately from economic viability).

- **Gate result for this stage**: Repeatable structurally; economical not verifiable.

## Findings
None open; L-02/L-03/L-04/L-05 affect fidelity; economics not verifiable.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) L-02, L-03, L-04, L-05 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/application-constraints.ts#applicationConditionsFromGeometry`, `src/farmbench/engine/application-constraints.ts#carryoverPlantBackMet`.
Changed files: `src/farmbench/engine/application-constraints.ts`, `src/farmbench/engine/community.ts`, `src/farmbench/tools/registry-work-order-activation.ts`, `src/farmbench/engine/crop-operations.ts`. Historical stage analysis above is retained; no runtime probe was run.
