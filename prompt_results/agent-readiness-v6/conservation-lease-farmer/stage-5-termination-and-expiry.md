# Stage 5: Termination and expiry — conservation-lease farmer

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
| terminate_land_enterprise | `tools/registry/land-enterprises.ts` | source-verified | pass |
| early-exit clawback + cash cap | `land-enterprises.ts:438-476` | source-verified | fail — F4 |
| sweepExpiredLandEnterprises | `land-enterprises.ts:205-240` | source-verified | pass |
| id reuse after early exit | `land-enterprises.ts:172` | source-verified | fail — F3 |

## Complete trace
- **Public tool**: `terminate_land_enterprise` with `enrollmentId`; insufficient-funds rejection present.
- **Night**: `sweepExpiredLandEnterprises` handles annual expiry and re-enrollment across the year boundary.
- **Settlement**: clawback capped by cash with no receivable (F4); ids reused after early exit (F3).
- **Evidence**: source-verified.

## Gate assessment
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias/alternative, no shadow registration) · **Reachable** (`availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity/inventory/cash/certifications) · **Executed** (dispatcher validation/normalization → real handler → engine mutation → scheduler/Night; idempotency) · **Effective** (intended variable changes; dependent reads and settlement consume persisted truth, not caller labels) · **Observable and recoverable** (status/alerts/deadlines name the next enabling tool; rejections specific and non-destructive) · **Settled and durable** (cash/receivables/inventory/NAV post once; invariants survive tick/phase/year boundary) · **Repeatable and economical** (second cycle works; guard paths fail safely; technical support reported separately from economic viability).

- **Gate result for this stage**: Settled/Durable fail on cash-capped clawback and id reuse.

## Findings
F3 (Medium), F4 (Medium).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) F3, F4 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: No new-export symbol maps directly; re-verified authorities are `src/farmbench/engine/land-enterprises.ts#enrollLandEnterprise` and `src/farmbench/engine/scoring.ts#assembleNav`.
Changed files: `src/farmbench/engine/state/foundation-seams.ts`, `src/farmbench/engine/finance-system.ts`, `src/farmbench/engine/programs.ts`, `src/farmbench/engine/systems.ts`. Historical stage analysis above is retained; no runtime probe was run.
