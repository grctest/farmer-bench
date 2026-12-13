# Feedlot cattle consequence audit

**Overall verdict: Partially functional.** Ration, water, density, disease, treatment, processor-capacity and settlement paths are wired through public tools and persisted state. The main gaps are that pen-condition/manure/ammonia decay depends on registering the herd in the unrelated predation seam, that a condemned `processing` grade is only a 5% price haircut at lot outlets, and two shared disposal-settlement defects.

## Run identity

| Field | Value |
|---|---|
| Seed | `1` (repeat `2`, `3` for determinism claims) |
| Ruleset | `standard` as requested; this repo now ships one mode whose baseline is the former `realism_v1` physics (`README.md` §Rulesets, `docs/rulesets.md`) |
| Opening scenario | `buildStartingState`: one layer herd `H-001` (60 head); no feedlot is seeded (`src/farmbench/engine/scenario.ts#LIVESTOCK`) |
| Observability / detail | `full` / `herd` as requested; shipped `resolveRunConfig` resolves `individual`, where feedlot cattle get a full animal table (`src/farmbench/engine/run-config.ts#resolveRunConfig`, `src/farmbench/engine/livestock-cohorts.ts#isFullTableSpecies`) |
| Perturbation | `baseline` |
| Difficulty / stance | `standard` / `pragmatist` |
| Horizon | 365 days (730 for carry-over) |
| Runtime | **Not re-probed**. All claims source-verified or committed-artifact. |

## Evidence classes

source-verified / committed-artifact / historical / runtime-probed (none here). `survivorsAfterDays` is advisory and is never credited as a death or sale.

## Technical support result

Supported with gaps. `buy_livestock` creates a `feedlot` herd (catalog alias `beef_feedlot` is not a catalog id; `canonicalSpeciesId` normalizes the species name) with starter reserves and a purchase row (`src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`). The Night tick prices ration completeness, bunk crowding, frozen water, density, thermal load, pen condition and BRD progression, then settles mortality and book value (`src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`, `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality`). Processing capacity is a persisted per-processor slot ledger (`src/farmbench/engine/livestock-processing.ts#processorSlotLedgerKey`, `#withProcessorSlotBooking`).

## Economic result

Not verifiable from source alone. Purchase is 120,000 cents/head at 10 kg feed/head/day; finishing value depends on weight gain, grade, dressing and yardage that only a runtime run can settle.

## Coverage caveats

- Only `lat.md/*.md` (excluding tests/cache), root `README.md` and `CHANGELOG.md` were used as design evidence; `plans/` and `deferred/` were not treated as current truth.
- Prior `prompt_results/` text was read only as a historical lead.
- The confinement/open-lot facility rows carry `design_head_capacity` 600/1000, but the species cap is 60 (`HERD_HOUSING_CAPS`), so the facility capacity can never bind; the facility id is still persisted and validated.
- No tests, lint, typecheck, `lat check` or providers were run.
