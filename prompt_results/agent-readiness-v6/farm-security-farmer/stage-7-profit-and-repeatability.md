# Stage 7: Profit and repeatability — farm-security farmer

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
| repeated patrol/alarm cycles | `engine/farm-security.ts` | source-verified | structurally present |
| avoided losses > control costs | `n/a` | not re-probed | no protected/unprotected A/B |
| 365-day terminal state | `n/a` | not re-probed | not claimed |

## Complete trace
- Technical support for repeated cycles is source-verified; cap recovery now works (resolved F4).
- Economic viability requires a fixed-seed protected/unprotected season comparison; none was run.
- Evidence: source-verified for structure; economics **Not verifiable**.

## Gate assessment
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias/alternative, no shadow registration) · **Reachable** (`availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity/inventory/cash/certifications) · **Executed** (dispatcher validation/normalization → real handler → engine mutation → scheduler/Night; idempotency) · **Effective** (intended variable changes; dependent reads and settlement consume persisted truth, not caller labels) · **Observable and recoverable** (status/alerts/deadlines name the next enabling tool; rejections specific and non-destructive) · **Settled and durable** (cash/receivables/inventory/NAV post once; invariants survive tick/phase/year boundary) · **Repeatable and economical** (second cycle works; guard paths fail safely; technical support reported separately from economic viability).

- **Gate result for this stage**: Repeatable structurally; economical not verifiable.

## Findings
None open; F1/F3 affect loss recognition; economics not verifiable.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) F1, F3 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/events.ts#activeHazardCount`, `src/farmbench/engine/events.ts#compoundLossFactor`.
Changed files: `src/farmbench/engine/farm-security.ts`, `src/farmbench/engine/events.ts`, `src/farmbench/engine/finance-system.ts`, `src/farmbench/tools/registry/farm-security.ts`. Historical stage analysis above is retained; no runtime probe was run.
