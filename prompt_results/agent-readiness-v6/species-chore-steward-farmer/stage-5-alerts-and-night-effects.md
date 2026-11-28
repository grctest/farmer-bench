# Stage 5: Alerts and Night effects — species-chore steward farmer

Evidence class policy (re-run 2026-11-28, current `src/` at `b22a8a34`):
- **source-verified** — traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **committed-artifact** — a prior dated report (2026-11-27); a lead only, not proof that today's source behaves identically.
- **runtime-probed** — a fixed-seed public-dispatcher execution; none was authorized or run, so runtime behavior is **not re-probed**.
- **historical** — a prior-audit claim not re-established against current source.

Design context: 365-day horizon, four-phase day clock. Seed/ruleset/opening scenario/horizon are recorded where the design documents them, but **no run evidence is claimed**. `bun test`, the full check chain, and live model providers were not run. A source-only audit can establish a defect or an arithmetic impossibility; it cannot establish runtime success or one-seed profitability. Prior `agent-readiness*/` / `code-quality*/` reports were consulted only after current findings were formed.

## Verdict
Technical support: **Partially functional**.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| speciesChoreAlerts ↔ status ↔ observation | `engine/species-husbandry.ts#speciesChoreAlerts:450; observe-views.ts` | source-verified | partial: status count-only (F2) |
| advanceSpeciesChoresNight live caller | `engine/labor-system.ts#runNightDomainPasses:701` | source-verified | pass |
| Litter decay / brooder expiry / missed notices | `engine/species-husbandry.ts#advanceSpeciesChoresNight:535-600` | source-verified | pass |
| Neglect penalty on owner-only and crew farms | `engine/labor-system.ts#createLaborSystem / #runNightDomainPasses` | source-verified | pass |

## Complete trace
- **Public tool/schema**: Alerts read through `get_observation` (aggregated), not a dedicated public status.
- **Registration/availability**: Read-only; no prerequisites beyond state.
- **Handler**: No synchronous handler; alerts are projections.
- **Engine mutation**: Night pass mutates `speciesDetail` decay fields and appends notices.
- **Scheduler/Night caller**: `advanceSpeciesChoresNight` called from `labor-system.ts:701` in `runNightDomainPasses` (owner and hired-crew paths).
- **Persisted state/invariants**: Notices bounded in state; `SPECIES_CHORE_MISSED` lacks named consumer (F4).
- **Observation/alert**: Alerts disclosed via `observe-alerts.ts`/`observe-views.ts`.
- **Ledger/NAV settlement**: Neglect penalties post to health/ledger in the Night pass.
- **Exact symbols/evidence**: As matrix; all source-verified.

## Gate assessment
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias), **Reachable** (`availableToolsForState`, prerequisites, phase locks, capacity/cash), **Executed** (dispatcher validation/normalization → handler → engine; scheduler/Night callers live), **Effective** (persisted truth, not caller labels, consumed by dependents and every sale outlet), **Observable and recoverable** (status/alerts name the next enabling tool; rejections non-destructive), **Settled and durable** (ledger/NAV post once; invariants survive tick/phase/year), **Repeatable and economical** (second cycle works; technical support reported separately from economic viability).

- **Gate result for this stage**: Executed pass (live Night caller); Observable partial (F2/F4).

## Findings
F2 (Medium), F4 (Low). Evidence: source-verified.
