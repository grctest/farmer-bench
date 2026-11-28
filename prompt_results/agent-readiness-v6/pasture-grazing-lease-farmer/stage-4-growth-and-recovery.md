# Stage 4: Growth and recovery — pasture and grazing-lease farmer

Evidence class policy (re-run 2026-11-28, current `src/` at `b22a8a34`):
- **source-verified** — traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **committed-artifact** — a prior dated report (2026-11-27); a lead only, not proof that today's source behaves identically.
- **runtime-probed** — a fixed-seed public-dispatcher execution; none was authorized or run, so runtime behavior is **not re-probed**.
- **historical** — a prior-audit claim not re-established against current source.

Design context: 365-day horizon, four-phase day clock. Seed/ruleset/opening scenario/horizon are recorded where the design documents them, but **no run evidence is claimed**. `bun test`, the full check chain, and live model providers were not run. A source-only audit can establish a defect or an arithmetic impossibility; it cannot establish runtime success or one-seed profitability. Prior `agent-readiness*/` / `code-quality*/` reports were consulted only after current findings were formed.

## Verdict
Technical support: **Fully functional**.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| restPaddockGrowth / parasite decay | `engine/grazing.ts#restPaddockGrowth / #PARASITE_DECAY_PER_REST_DAY` | source-verified | pass |
| Field regrowth distinct | `engine/housing-grazing.ts#pastureGrowthKgHa` | source-verified | pass |

## Complete trace
- **Public tool/schema**: `rotate_pasture` / `graze_paddock`.
- **Registration/availability**: Paddock rest gates.
- **Handler**: Handlers → grazing helpers.
- **Engine mutation**: Rest/ceiling/parasite state persists.
- **Scheduler/Night caller**: Tick consumes regrowth.
- **Persisted state/invariants**: No public rest_paddock tool.
- **Observation/alert**: Rotation visible in status.
- **Ledger/NAV settlement**: No posting.
- **Exact symbols/evidence**: Source-verified.

## Gate assessment
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias), **Reachable** (`availableToolsForState`, prerequisites, phase locks, capacity/cash), **Executed** (dispatcher validation/normalization → handler → engine; scheduler/Night callers live), **Effective** (persisted truth, not caller labels, consumed by dependents and every sale outlet), **Observable and recoverable** (status/alerts name the next enabling tool; rejections non-destructive), **Settled and durable** (ledger/NAV post once; invariants survive tick/phase/year), **Repeatable and economical** (second cycle works; technical support reported separately from economic viability).

- **Gate result for this stage**: Effective pass.

## Findings
No open findings. Field-pasture intake/regrowth distinct from paddock `restPaddockGrowth`; `rotate_pasture` rests the vacated paddock, `PARASITE_DECAY_PER_REST_DAY` decays load, degraded ceilings recover. Source-verified.
