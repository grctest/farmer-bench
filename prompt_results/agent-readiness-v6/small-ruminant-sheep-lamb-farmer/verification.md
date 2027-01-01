# Verification

Source re-verification on 2026-12-28 against the current `src/` and `lat.md/` tree. **No runtime probe was run**, and no `bun test`/full check chain/live model provider was executed.

## What was verified in source

1. Every source symbol named in the prompt resolves (file present, exported, one-or-more references across `src/`).
2. Every `lat.md` document named in the prompt exists, and the cited section headings resolve.
3. Registry exposure: each required tool exists in `TOOL_REGISTRY`, has a phase/domain, is provider-visible (no `placeholder: true`), and is reachable through `availableToolsForState` under the stated predicates.
4. Argument surface: handler-read keys for the sheep paths exist in the generated/closed schema surface or are alias-mapped by `normalizeToolArgKeys` (`herd_id`→`herdId`, `product_id`→`productId`, etc.). One drift is recorded (F12-06).
5. Night wiring: `advanceSpeciesChoresNight` (labor-system.ts:580), `advancePredationNight` (labor-system.ts:571), `advancePaddocksNight` (livestock.ts:452), `advanceHerdWorkNight` (called from the Night herd-work pass) and `advanceForageNight` have live callers.
6. Sale gate parity: `livestockSaleGate` is invoked by `sellLivestockProduct`, `process_livestock`, live `sellLivestock`, `manageLivestockDepth` (`auction`/`processor_delivery`), and `send_to_processing`.
7. Settlement: cash/ledger updates re-derive from `postLedgerEntry`; `assertLivestock`/`assertPredationState` bound persisted seams; `scoreFarmRun` includes herd/inventory/liability state.

## Source symbol anchors

| Anchor | File | Symbol | Exported | Occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/engine/species-husbandry.ts#SPECIES_CHORES` | yes | yes | yes | 8 |
| `src/farmbench/engine/species-husbandry.ts#registerSpeciesDetail` | yes | yes | yes | 3 |
| `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` | yes | yes | yes | 3 |
| `src/farmbench/engine/species-husbandry.ts#speciesChoreAlerts` | yes | yes | yes | 7 |
| `src/farmbench/engine/species-husbandry.ts#advanceSpeciesChoresNight` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry/species-husbandry.ts#speciesHusbandryToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/engine/routine-husbandry.ts#routineOperatorSkill` | yes | yes | yes | 7 |
| `src/farmbench/engine/routine-husbandry.ts#applyRoutineProcedure` | yes | yes | yes | 3 |
| `src/farmbench/engine/routine-husbandry.ts#ROUTINE_PROCEDURES` | yes | yes | yes | 7 |
| `src/farmbench/engine/herd-work.ts#scheduleHerdWorkDay` | yes | yes | yes | 3 |
| `src/farmbench/engine/herd-work.ts#runHoofTrimSession` | yes | yes | yes | 5 |
| `src/farmbench/engine/herd-work.ts#runWeighSession` | yes | yes | yes | 3 |
| `src/farmbench/engine/herd-work.ts#runDrenchDecision` | yes | yes | yes | 3 |
| `src/farmbench/engine/herd-work.ts#advanceHerdWorkNight` | yes | yes | yes | 3 |
| `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#manageLivestockHusbandry` | yes | yes | yes | 3 |
| `src/farmbench/tools/livestock/registry-livestock-parasites.ts#handleParasiteActions` | yes | yes | yes | 3 |
| `src/farmbench/engine/animal-enterprises.ts#shearWool` | yes | yes | yes | 3 |
| `src/farmbench/engine/animal-enterprises.ts#livestockProductLotAmounts` | yes | yes | yes | 5 |
| `src/farmbench/engine/livestock-husbandry.ts#shearReliefActive` | yes | yes | yes | 6 |
| `src/farmbench/engine/livestock-husbandry.ts#shearingYield` | yes | yes | yes | 4 |
| `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/engine/grazing.ts#checkRotation` | yes | yes | yes | 8 |
| `src/farmbench/engine/grazing.ts#grazePaddock` | yes | yes | yes | 6 |
| `src/farmbench/engine/grazing.ts#PADDOCK_REST_DAYS_REQUIRED` | yes | yes | yes | 14 |
| `src/farmbench/engine/grazing.ts#RESIDUAL_MIN_CM` | yes | yes | yes | 6 |
| `src/farmbench/engine/housing-grazing.ts#stockingDensityAuHa` | yes | yes | yes | 5 |
| `src/farmbench/engine/housing-grazing.ts#overstockingMortalityUplift` | yes | yes | yes | 5 |
| `src/farmbench/engine/housing.ts#checkHousingCapacity` | yes | yes | yes | 7 |
| `src/farmbench/engine/predation.ts#advancePredationNight` | yes | yes | yes | 3 |
| `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` | yes | yes | yes | 9 |
| `src/farmbench/tools/livestock/registry-livestock-sales.ts#speciesForLivestockProduct` | yes | yes | yes | 9 |
| `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry/markets.ts#marketsToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` | yes | yes | yes | 13 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 43 |
| `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock` | yes | yes | yes | 5 |
| `src/farmbench/engine/state/invariants-livestock.ts#assertPredationState` | yes | yes | yes | 3 |
| `src/farmbench/engine/calibrated-livestock.ts#SPECIES_LIFECYCLE_BASELINES` | yes | yes | yes | 10 |
| `src/farmbench/engine/livestock-reserves.ts#dailyMortality` | yes | yes | yes | 4 |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 517 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 27 |
| `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS` | yes | yes | yes | 4 |
| `src/farmbench/engine/calibrated-livestock.ts#normalizeCalibratedSpeciesId` | yes | yes | yes | 3 |
| `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents` | yes | yes | yes | 4 |

## Source files cited in the prompt

All 23 cited source files were confirmed present:
`animal-enterprises.ts`, `calibrated-livestock.ts`, `grazing.ts`, `herd-work.ts`, `housing-grazing.ts`, `housing.ts`, `ledger.ts`, `livestock-husbandry.ts`, `livestock-reserves.ts`, `livestock-sale-gate.ts`, `observe.ts`, `predation.ts`, `routine-husbandry.ts`, `scoring.ts`, `species-husbandry.ts`, `state/invariants-livestock.ts`, `tools/livestock/registry-livestock-depth.ts`, `tools/livestock/registry-livestock-husbandry.ts`, `tools/livestock/registry-livestock-parasites.ts`, `tools/livestock/registry-livestock-sales.ts`, `tools/registry/animal-care.ts`, `tools/registry/markets.ts`, `tools/registry/species-husbandry.ts`.

## `lat.md` references

| Reference | Resolved |
|---|---|
| `lat.md/tool-catalog.md` | yes |
| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/livestock-systems.md` (incl. Disease, Nutrition, Welfare, Housing and grazing, Movement/processing/reportables, Routine procedures, Species-specific husbandry, Predation and barn hygiene, Herd-work days) | yes |
| `lat.md/livestock.md` | yes |
| `lat.md/nutrient-herd-detail.md` | yes |
| `lat.md/community-welfare.md` | yes |
| `lat.md/environmental-systems.md` | yes |
| `lat.md/crops.md` | yes |
| `lat.md/events-markets.md` | yes |
| `lat.md/marketing-channels.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/compliance-trade.md` | yes |
| `lat.md/finance.md` | yes |
| `lat.md/finance-night.md` | yes |
| `lat.md/runner-scripts.md#Stress packs and scenario families` | yes |
| `lat.md/validity-evidence.md#Coverage and methodology` | yes |
| `lat.md/error-model.md#Validation boundaries` | yes |
| `lat.md/validity.md#Publication gates` | yes |

## What was NOT verified (runtime gaps)

| Check | Status |
|---|---|
| Fixed-seed 365-day dispatcher playthrough | not run (no operator authorization) |
| 365-day margin after feed, shearing, disease control | not run |
| Second-year shear/sale cycle repeatability | not run |
| Observation/NAV survival across tick/phase/year boundaries | not run |
| Harness fault-freedom | not run |

## Summary

- Source anchors checked: 44; missing: 0; unexported: 0; zero-caller (except documented `WOOL_KG_PER_HEAD`): 0.
- `lat.md` references unresolved: 0.
- Findings: 1 High (F12-03), 2 Medium (F12-04, F12-05), 4 Low (F12-06, F12-07, F12-08, F12-09).
- No runtime claim is made; the overall verdict is **Partially functional (source-only)** with **economic result: not verifiable** in this pass.


---

## Post-remediation verification (2026-12-31)

All commands were run from the repo root with `timeout 180`. No full suite, whole-repo typecheck, build or golden regeneration was run.

| Command | Result |
|---|---|
| `timeout 180 bun test tests/unit/agent-readiness-v6-small-ruminant-sheep-lamb-farmer.test.ts` | 14 pass, 0 fail (new regressions for F12-03..F12-09) |
| `timeout 180 bun test tests/unit/w1-routine-skill.test.ts tests/unit/engine/animal-care-expansion.test.ts` | 8 pass, 0 fail (F12-06 corrected contract) |
| `timeout 180 bun test tests/unit/engine/herd-work.test.ts tests/unit/engine/herd-work-v6.test.ts` | 23 pass, 0 fail (F12-03 shared drench authority) |
| `timeout 180 bun test tests/unit/engine/species-husbandry.test.ts tests/unit/w4-poultry.test.ts` | 19 pass, 0 fail (F12-05 species hoof guard) |
| `timeout 180 bun test tests/unit/entity-readiness/animals-sheep.test.ts tests/unit/entity-readiness/animals-sheep-consequences.test.ts` | 51 pass, 0 fail (sheep surface, wool authority) |
| `timeout 180 bun test tests/unit/agent-readiness-v6-routine-procedures.test.ts` | 14 pass, 0 fail |
| `timeout 180 bun test tests/unit/engine/livestock-husbandry-reproduction.test.ts` | 16 pass, 0 fail (direct drench tests updated to published products) |
| `timeout 180 bunx biome check <all 16 touched files>` | no errors (11 pre-existing warnings, 2 infos) |

### Known unrelated pre-existing failures observed during narrow runs

These were present in files outside this report's finding scope and were not modified:

- `tests/unit/engine/livestock-breeding-health.test.ts`: 3 failures (`VET_SCRIPT_REQUIRED` vs `OK` expectation for legacy caller-only vet script; cull-value sale assertions).
- `tests/unit/w4-care.test.ts`: `a drench product is checked against species treatment rules` expects `PRODUCT_SPECIES_MISMATCH` for the default layer herd, but `wormer` is licensed for layers.
- `tests/unit/engine/agent-readiness-wave-g.test.ts` / `tests/unit/agent-readiness-v2-crossfile.test.ts`: stale codes (`WRONG_SPECIES` vs `SPECIES_NOT_ALLOWED`) and a `CAPACITY_EXCEEDED` session expectation.
- `tests/unit/tools/tool-name-surface.test.ts`: `get_info_network` night discovery expectation.

Runtime economic probe (fixed-seed 365-day playthrough) remains **not run**; economic result is still **not probed**.
