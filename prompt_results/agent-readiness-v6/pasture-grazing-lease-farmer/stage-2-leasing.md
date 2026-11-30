# Stage 2: Leasing — pasture and grazing-lease farmer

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
| lease_pasture per-acre/per-AUM mutual exclusivity | `leasesToolEntries:962-1094` | source-verified | pass |
| AUM conversion + field materialization | `parcel-transfers.ts#grazingLeaseCents` | source-verified | pass |
| ignoredArgs mislabels honored inputs | `tools/registry/leases.ts:976-979` | source-verified | fail — F2 |
| duplicate-lease behavior | `engine/lease-engine.ts` | source-verified | pass |

## Complete trace
- **Public tool**: `lease_pasture` with acres/rate or AUM/rate.
- **Handler**: clamps and uses rates/AUM, but reports them as ignored (F2).
- **Evidence**: source-verified.

## Gate assessment
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias/alternative, no shadow registration) · **Reachable** (`availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity/inventory/cash/certifications) · **Executed** (dispatcher validation/normalization → real handler → engine mutation → scheduler/Night; idempotency) · **Effective** (intended variable changes; dependent reads and settlement consume persisted truth, not caller labels) · **Observable and recoverable** (status/alerts/deadlines name the next enabling tool; rejections specific and non-destructive) · **Settled and durable** (cash/receivables/inventory/NAV post once; invariants survive tick/phase/year boundary) · **Repeatable and economical** (second cycle works; guard paths fail safely; technical support reported separately from economic viability).

- **Gate result for this stage**: Observable fails on misleading `ignoredArgs` (F2).

## Findings
F2 (Medium).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) F2 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/soil.ts#coverFractionForField`, `src/farmbench/engine/grazing.ts` (current owner of grazing allocation).
Changed files: `src/farmbench/engine/grazing.ts`, `src/farmbench/engine/soil.ts`, `src/farmbench/engine/livestock-tick.ts`, `src/farmbench/tools/registry/leases.ts`. Historical stage analysis above is retained; no runtime probe was run.
