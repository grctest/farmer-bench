# Stage 7 — Profit and repeatability

## Stage verdict

Not verifiable. Chore fees post real cash and eggs can become saleable inventory, but no fixed-seed 365-day chore-discipline season was executed; commits are guarded by phase/species/cash and duplicate same-day behavior is partly covered.

## Scope

Complete repeated daily and interval chores across 365 days; verify egg/litter/health/care effects change cash or NAV, duplicate same-day calls fail safely, and report technical support separately from economic viability.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | Chore tools M/A/E; reads `*`. | source-verified |
| Provider schema / fallback / aliases | See stages 2 and 3. | source-verified |
| Dispatcher validation | `validateToolArgs`; closed chore id, phase lock and idempotency via `callId`/content hash in `src/farmbench/runner/dispatcher.ts#invokeTool`. | source-verified |
| Handler | Each accepted chore posts labor debit/cash credit once; same-day `collect_eggs` returns `PRECONDITION_FAILED`. | source-verified |
| Engine mutation | `performSpeciesChore` patches/health/care/eggs; Night decay absent (SC-01); predation risk separate (SC-02). | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/systems.ts#createStandardSystems` and `src/farmbench/engine/labor-system.ts#runNightDomainPasses` (:542-565). | source-verified |
| Persisted state / invariants | Bounded `speciesDetail` and care records via `assertStateInvariants`/`invariants-extra.ts:439-453`. | source-verified |
| Observation | `get_species_status`, `get_herd_status`, `get_observation`. | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#scoreFarmRun`; `src/farmbench/engine/zone-observability.ts#livestockNavValueCents`. | source-verified |

## Positive path

A disciplined season collects eggs daily, manages litter on interval and walks dogs weekly; egg lots settle cash and health/condition changes lift terminal NAV.

## Negative / guard path

Duplicate same-day egg collection is rejected non-destructively; missed chores currently incur no decay/penalty (SC-01), so a neglect control would not diverge on those seams.

## Citations

`src/farmbench/engine/species-husbandry.ts#performSpeciesChore`, `#advanceSpeciesChoresNight`; `src/farmbench/runner/dispatcher.ts#invokeTool`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#scoreFarmRun`; `docs/reference/scripted-year-baseline.json` (committed artifact, no chore band).

## Stage findings

- **SC-03 — Low:** chore economics and careful-vs-neglect divergence remain unresolved without a fixed-seed counterfactual and published band; SC-01 currently prevents the neglect side from diverging on species-chore seams.
