# Stage 1: Orientation — species-chore steward farmer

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
| Six chores with costs/intervals/health deltas | `engine/species-husbandry.ts#SPECIES_CHORES:100` | source-verified | pass |
| Species eligibility mapping | `engine/species-husbandry.ts#detailKindFor:167` | source-verified | pass (layer/broiler→poultry; sheep/doe/goat→small_ruminant; guardian_dog/dog→working_dog) |
| Guardian dogs publicly buyable | `catalog/data/animals/animals.json (id guardian_dog)` | source-verified | pass |
| Registration/due/cost/health visible | `tools/registry/species-husbandry.ts#get_species_status:77-98` | source-verified | partial: due is a count only (F2) |
| Full due detail via observation | `engine/species-husbandry.ts#speciesChoreAlerts:450 → observe-views.ts` | source-verified | pass via get_observation |

## Complete trace
- **Public tool/schema**: `get_species_status` (domain livestock, phase `*`, read-only) at `tools/registry/species-husbandry.ts:77-98`; closed schema in `tools/input-schema-fallbacks.json`.
- **Registration/availability**: No prerequisite; `availableToolsForState` (`tools/registry.ts:714`) filters phase `*`; read-only tool callable in every phase.
- **Handler**: Handler maps registered herds to `{herdId, speciesId, ...speciesDetail}` plus `due: speciesChoreAlerts(state).length`.
- **Engine mutation**: None (read-only).
- **Scheduler/Night caller**: None needed.
- **Persisted state/invariants**: `SpeciesDetailState.kind` ∈ poultry/small_ruminant/working_dog, asserted in `state/invariants-extra.ts`.
- **Observation/alert**: Full alerts (id/message/severity/enablingTool) spread into observation (`engine/observe-views.ts`).
- **Ledger/NAV settlement**: No posting; `livestockNavValueCents` (`zone-observability.ts:305`, used `scoring.ts:446`) values herds as livestock.
- **Exact symbols/evidence**: As matrix; all source-verified.

## Gate assessment
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias), **Reachable** (`availableToolsForState`, prerequisites, phase locks, capacity/cash), **Executed** (dispatcher validation/normalization → handler → engine; scheduler/Night callers live), **Effective** (persisted truth, not caller labels, consumed by dependents and every sale outlet), **Observable and recoverable** (status/alerts name the next enabling tool; rejections non-destructive), **Settled and durable** (ledger/NAV post once; invariants survive tick/phase/year), **Repeatable and economical** (second cycle works; technical support reported separately from economic viability).

- **Gate result for this stage**: Exposed/Reachable/Observable pass with truncation (F2); Effective partial.

## Findings
F2 (Medium) — status truncates due detail to a count. Evidence: source-verified.
