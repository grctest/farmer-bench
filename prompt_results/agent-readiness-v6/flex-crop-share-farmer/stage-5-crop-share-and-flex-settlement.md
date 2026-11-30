# Stage 5: Crop-share and flex settlement — flex and crop-share lease farmer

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
| settle_crop_share structure-derived inputs | `leasesToolEntries` | source-verified | pass |
| CS scheduled id uniqueness | `tools/registry/leases.ts:1248` | source-verified | fail — F2 |
| flex scheduled amount label | `tools/registry/leases.ts:1296` | source-verified | fail — F3 |
| Night split postings | `engine/lease-engine.ts#leaseStructureSettlement` | source-verified | pass |

## Complete trace
- **Public tool**: `settle_crop_share`; bushels/price/share/input-cost and flex trigger/bonus derived from state.
- **Scheduling**: ids use array length (F2); flex `amountCents` stores base rent (F3).
- **Night**: `settlementSweepsNight`/`leaseStructureSettlement` post the recomputed amount.
- **Evidence**: source-verified; caller economics cannot mint/erase value at this re-run.

## Gate assessment
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias/alternative, no shadow registration) · **Reachable** (`availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity/inventory/cash/certifications) · **Executed** (dispatcher validation/normalization → real handler → engine mutation → scheduler/Night; idempotency) · **Effective** (intended variable changes; dependent reads and settlement consume persisted truth, not caller labels) · **Observable and recoverable** (status/alerts/deadlines name the next enabling tool; rejections specific and non-destructive) · **Settled and durable** (cash/receivables/inventory/NAV post once; invariants survive tick/phase/year boundary) · **Repeatable and economical** (second cycle works; guard paths fail safely; technical support reported separately from economic viability).

- **Gate result for this stage**: Settled fails on id reuse and label drift (F2, F3).

## Findings
F2 (Medium), F3 (Medium).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) F2, F3 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/credit.ts#lenderStandingTermFactor`.
Changed files: `src/farmbench/engine/finance/obligations-night.ts`, `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/finance-system.ts`, `src/farmbench/engine/systems.ts`. Historical stage analysis above is retained; no runtime probe was run.
