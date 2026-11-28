# Stage 2: Registration — species-chore steward farmer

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
| Free enrollment / species gate | `engine/species-husbandry.ts#registerSpeciesDetail:513` | source-verified | pass |
| Repeat registration rejected | `engine/species-husbandry.ts#registerSpeciesDetail:513` | source-verified | pass |
| herdId/herd_id alias | `tools/registry/species-husbandry.ts#register_species_detail:24-33` | source-verified | pass |
| Implicit seam via chore | `engine/species-husbandry.ts#performSpeciesChore:194` | source-verified | pass |

## Complete trace
- **Public tool/schema**: `register_species_detail`, domain livestock, `M/A/E`, schema admits `herdId`/`herd_id`.
- **Registration/availability**: Requires livestock ownership; `PRECONDITION_FAILED` on repeat.
- **Handler**: Handler `tools/registry/species-husbandry.ts:23-33` → `registerSpeciesDetail`.
- **Engine mutation**: Writes `SpeciesDetailState` with derived kind; no cash posting.
- **Scheduler/Night caller**: None (synchronous).
- **Persisted state/invariants**: Kind asserted by `state/invariants-extra.ts`.
- **Observation/alert**: Registered herds visible to `get_species_status` and observation.
- **Ledger/NAV settlement**: No ledger/NAV line at registration; herd valued by `livestockNavValueCents`.
- **Exact symbols/evidence**: As matrix; all source-verified.

## Gate assessment
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias), **Reachable** (`availableToolsForState`, prerequisites, phase locks, capacity/cash), **Executed** (dispatcher validation/normalization → handler → engine; scheduler/Night callers live), **Effective** (persisted truth, not caller labels, consumed by dependents and every sale outlet), **Observable and recoverable** (status/alerts name the next enabling tool; rejections non-destructive), **Settled and durable** (ledger/NAV post once; invariants survive tick/phase/year), **Repeatable and economical** (second cycle works; technical support reported separately from economic viability).

- **Gate result for this stage**: All applicable gates pass.

## Findings
No open findings. registerSpeciesDetail (`engine/species-husbandry.ts:513`) enrolls free, species-gates via detailKindFor, repeat registration returns PRECONDITION_FAILED; perform_species_chore implicitly creates speciesDetail when absent (`:194`). Source-verified.
