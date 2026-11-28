# Stage 7: Profit and repeatability — species-chore steward farmer

Evidence class policy (re-run 2026-11-28, current `src/` at `b22a8a34`):
- **source-verified** — traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **committed-artifact** — a prior dated report (2026-11-27); a lead only, not proof that today's source behaves identically.
- **runtime-probed** — a fixed-seed public-dispatcher execution; none was authorized or run, so runtime behavior is **not re-probed**.
- **historical** — a prior-audit claim not re-established against current source.

Design context: 365-day horizon, four-phase day clock. Seed/ruleset/opening scenario/horizon are recorded where the design documents them, but **no run evidence is claimed**. `bun test`, the full check chain, and live model providers were not run. A source-only audit can establish a defect or an arithmetic impossibility; it cannot establish runtime success or one-seed profitability. Prior `agent-readiness*/` / `code-quality*/` reports were consulted only after current findings were formed.

## Verdict
Technical support: **Not verifiable**.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| 365-day terminal path | `n/a — no authorized probe` | source-verified | not re-probed |
| Duplicate same-day chore fails safely | `engine/species-husbandry.ts:197-204` | source-verified | pass |
| Egg/litter/health effects on cash/NAV | `engine/species-husbandry.ts:264-276; scoring.ts:446` | source-verified | partial: no saleable egg lot (F3) |

## Complete trace
- **Public tool/schema**: `get_species_status` / `get_welfare_report` for end-of-run reads.
- **Registration/availability**: Requires a documented fixed seed (design default; no run claimed).
- **Handler**: Chore/register handlers drive the season.
- **Engine mutation**: Litter/health/care state persists across ticks and year boundary.
- **Scheduler/Night caller**: Night passes run each tick.
- **Persisted state/invariants**: Invariants survive tick/phase/year boundary (guard structure).
- **Observation/alert**: Observation discloses due work.
- **Ledger/NAV settlement**: Ledger/NAV post once; no run evidence.
- **Exact symbols/evidence**: As matrix; source-verified guards only, runtime not re-probed.

## Gate assessment
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias), **Reachable** (`availableToolsForState`, prerequisites, phase locks, capacity/cash), **Executed** (dispatcher validation/normalization → handler → engine; scheduler/Night callers live), **Effective** (persisted truth, not caller labels, consumed by dependents and every sale outlet), **Observable and recoverable** (status/alerts name the next enabling tool; rejections non-destructive), **Settled and durable** (ledger/NAV post once; invariants survive tick/phase/year), **Repeatable and economical** (second cycle works; technical support reported separately from economic viability).

- **Gate result for this stage**: Repeatable mechanically (same-tick guard); economic viability not verifiable by source alone.

## Findings
F3 (Medium), F6 (Low). Technical support partially functional; economic viability Not verifiable — no fixed-seed 365-day run was performed. Source-verified; no runtime probe.
