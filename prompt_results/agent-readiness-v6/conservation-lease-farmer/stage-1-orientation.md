# Stage 1: Orientation — conservation-lease farmer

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
| get_land_enterprise_status | `tools/registry/land-enterprises.ts` | source-verified | pass |
| get_observation / get_profit_levers | `tools/registry/observability.ts` | source-verified | pass |
| kinds, payment bands, restrictions, duty dates | `engine/land-enterprises.ts#landEnterpriseStatusView` | source-verified | pass |

## Complete trace
- **Public tools**: status/observation/profit-lever reads, operations domain.
- **Handler → engine**: status projects enrollment terms and duty previews from persisted state.
- **Evidence**: source-verified; no runtime probe.

## Gate assessment
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias/alternative, no shadow registration) · **Reachable** (`availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity/inventory/cash/certifications) · **Executed** (dispatcher validation/normalization → real handler → engine mutation → scheduler/Night; idempotency) · **Effective** (intended variable changes; dependent reads and settlement consume persisted truth, not caller labels) · **Observable and recoverable** (status/alerts/deadlines name the next enabling tool; rejections specific and non-destructive) · **Settled and durable** (cash/receivables/inventory/NAV post once; invariants survive tick/phase/year boundary) · **Repeatable and economical** (second cycle works; guard paths fail safely; technical support reported separately from economic viability).

- **Gate result for this stage**: Exposed/Reachable/Observable pass for orientation.

## Findings
None open.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Fully functional by source** — no still-open finding in `findings-and-fixes.md` maps to this stage. Implementation context: New/relevant symbols: No new-export symbol maps directly; re-verified authorities are `src/farmbench/engine/land-enterprises.ts#enrollLandEnterprise` and `src/farmbench/engine/scoring.ts#assembleNav`.
Changed files: `src/farmbench/engine/state/foundation-seams.ts`, `src/farmbench/engine/finance-system.ts`, `src/farmbench/engine/programs.ts`, `src/farmbench/engine/systems.ts`. Historical stage analysis above is retained; no runtime probe was run.
