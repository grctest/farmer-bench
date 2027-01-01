# Verification

Re-verification on 2026-12-28 against the current `src/` and `lat.md/` tree.
No runtime (dispatcher / model-provider) probe was run. Evidence class for
everything below: `source-verified`.

## Method

1. Read the required design docs: all non-test Markdown under `lat.md/` plus
   root `README.md` and `CHANGELOG.md` (list below). Skipped `lat.md/tests/**`
   and `lat.md/.cache/**`; did not read `plans/` or `deferred/`.
2. Starting at `TOOL_REGISTRY`, traced
   `providerVisibleTools` / `exportToolSchemas` → `availableToolsForState` →
   `validateToolArgs` / `normalizeToolArgKeys` → `invokeTool` → handler →
   engine mutation → scheduler / Night caller → observation → ledger/NAV →
   invariants.
3. Grepped for callers of every named helper (to distinguish live callers from
   dead constants).
4. Ran deterministic arithmetic from source constants and catalog files for the
   layer and broiler economics (seed 7, default ruleset, 365-day horizon,
   default opening state). This is source-derived arithmetic, not a runtime
   result.

## Source symbol anchors (all prompt-cited symbols)

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` |
|---|---|---|---|---|
| `src/farmbench/tools/registry/poultry.ts#poultryToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/engine/poultry.ts#registerPoultryCycle` | yes | yes | yes | 3 |
| `src/farmbench/engine/poultry.ts#advanceHatcheryNight` | yes | yes | yes | 3 |
| `src/farmbench/engine/poultry.ts#advanceLayerProgramNight` | yes | yes | yes | 3 |
| `src/farmbench/engine/poultry.ts#layerProductionFactor` | yes | yes | yes | 9 |
| `src/farmbench/engine/labor-system.ts#createLaborSystem` | yes | yes | yes | 5 |
| `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock` | yes | yes | yes | 17 |
| `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` | yes | yes | yes (re-exported via `registry-livestock.ts`) | 9 |
| `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry/species-husbandry.ts#speciesHusbandryToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/tools/registry/predation.ts#predationToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` | yes | yes | yes | 9 |
| `src/farmbench/tools/livestock/registry-livestock-sales.ts#speciesForLivestockProduct` | yes | yes | yes | 9 |
| `src/farmbench/tools/registry/markets.ts#marketsToolEntries` | yes | yes | yes | 3 |
| `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` | yes | yes | yes | 13 |
| `src/farmbench/engine/state/invariants-livestock.ts#assertPoultryState` | yes | yes | yes | 3 |
| `src/farmbench/engine/state/invariants-livestock.ts#assertPredationState` | yes | yes | yes | 3 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 41 |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 516 |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 26 |
| `src/farmbench/engine/poultry.ts#INCUBATION_DAYS` | yes | yes | yes | 4 |
| `src/farmbench/engine/poultry.ts#PULLET_REARING_DAYS` | yes | yes | yes | 8 |
| `src/farmbench/engine/poultry.ts#BROILER_GROWOUT_DAYS` | yes | yes | yes | 6 |
| `src/farmbench/engine/calibrated-livestock.ts#SPECIES_LIFECYCLE_BASELINES` | yes | yes | yes | 10 |
| `src/farmbench/engine/livestock-reserves.ts#reserveCoverageDays` | yes | yes | yes | 8 |
| `src/farmbench/engine/livestock-reserves.ts#dailyMortality` | yes | yes | yes | 17 |
| `src/farmbench/engine/housing.ts#checkHousingCapacity` | yes | yes | yes | 7 |
| `src/farmbench/engine/poultry.ts#poultryNextActions` | yes | yes | yes | 16 |
| `src/farmbench/engine/poultry.ts#poultryFlockObservation` | yes | yes | yes | 3 |
| `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents` | yes | yes | yes | 4 |

Zero-caller anchors: none for the prompt-cited symbols. (One *not*-cited
constant, `HOUSING_GUIDE_MATRIX[*].housingCostCentsPerHeadDay`, has zero
callers — recorded as F-05.)

## Live-caller checks (no dead constants)

| Helper / constant | Live caller(s) found |
|---|---|
| `dailyMortality` | `livestock-tick-helpers.ts:444` (`settleMortality`) |
| `reserveCoverageDays` | `livestock-reserves.ts:361,364,373,374`; `herdDetailView` |
| `checkHousingCapacity` | `buyLivestock`, `placeChicks`, `checkHousingCapacity` callers (7 occurrences) |
| `layerProductionFactor` | `livestock-tick-helpers.ts:365` → tick accrual; `species-husbandry.ts` `collect_eggs` |
| `advanceHatcheryNight` / `advanceLayerProgramNight` | `runNightDomainPasses` in `createLaborSystem` (`labor-system.ts`) |
| `assertPoultryState` / `assertPredationState` | invariant hub (`invariants-livestock.ts` export consumers) |
| `postLedgerEntry` | 516 occurrences, used by every settlement path |
| `scoreFarmRun` | terminal scoring (26 occurrences) |

## Source files cited by the prompt (all present)

`engine/calibrated-livestock.ts`, `engine/housing.ts`,
`engine/labor-system.ts`, `engine/ledger.ts`, `engine/livestock-reserves.ts`,
`engine/livestock-sale-gate.ts`, `engine/observe.ts`, `engine/poultry.ts`,
`engine/scoring.ts`, `engine/state/invariants-livestock.ts`,
`tools/livestock/registry-livestock-sales.ts`,
`tools/livestock/registry-livestock.ts`, `tools/registry/animal-care.ts`,
`tools/registry/markets.ts`, `tools/registry/poultry.ts`,
`tools/registry/predation.ts`, `tools/registry/species-husbandry.ts`.

Additional source files read for the traces (not in the prompt's list):
`src/farmbench/engine/livestock-tick.ts`, `livestock-tick-helpers.ts`,
`livestock-growth.ts`, `livestock-disease.ts`, `livestock-processing.ts`,
`livestock-welfare.ts`, `livestock-movements.ts`, `livestock-health.ts`,
`species-husbandry.ts`, `predation.ts`, `herd-work.ts`, `herd-health-programme.ts`,
`profit-opportunities.ts`, `active-domains.ts`,
`tools/registry/herd-health.ts`, `tools/registry/housing.ts`,
`tools/registry/profit-levers.ts`, `tools/registry/species-husbandry.ts`,
`tools/livestock/registry-livestock-followups.ts`,
`tools/livestock/livestock.ts`, `tools/registry.ts`,
`catalog/data/animals/animals.json`, `catalog/data/products/livestock.json`,
`catalog/data/products/feed.json`, `catalog/data/products/housing.json`.

## Design docs read

`lat.md/lat.md`, `lat.md/provenance-integrity.md`, `lat.md/tool-catalog.md`,
`lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/livestock.md`,
`lat.md/livestock-systems.md`, `lat.md/nutrient-herd-detail.md`,
`lat.md/environmental-systems.md`, `lat.md/tool-domains.md`,
`lat.md/machinery-labor.md`, `lat.md/compliance-trade.md`,
`lat.md/marketing-channels.md`, `lat.md/events-markets.md`,
`lat.md/finance.md`, `lat.md/runner-scripts.md`,
`lat.md/validity-evidence.md`, `lat.md/error-model.md`, `lat.md/validity.md`,
`README.md`, `CHANGELOG.md`. All present.

## Probe status

- Fixed-seed public-dispatcher probe: **not run** (requires explicit operator
  authorization, which was not granted).
- Therefore no `runtime-probed` claims are made.
- `bun test` and the full check chain were not run (per prompt instruction).

## Summary

- Anchors checked: 30; missing: 0; zero-caller: 0; unexported: 0.
- Design-doc paths checked: 21; missing: 0.
- Findings recorded: 3 High (F-01, F-02, F-03), 4 Medium (F-04, F-05, F-06,
  F-10), 4 Low (F-07, F-08, F-09, F-11).

---

## Post-remediation verification (2026-12-30)

All commands were run from the repository root (`/workspace/farmer-bench`) and
scoped to the touched/new files. No full-suite run, no golden regeneration.

### Commands and results

| Command | Result |
|---|---|
| `bunx biome check --write <12 touched src files>` | 0 errors (18 pre-existing warnings) |
| `bun test tests/unit/v6-chicken-farmer.test.ts` | 17 pass, 0 fail |
| `bun test tests/unit/engine/poultry.test.ts` | 18 pass, 0 fail |
| `bun test tests/unit/engine/species-husbandry.test.ts` | 7 pass, 0 fail |
| `bun test tests/unit/engine/housing.test.ts` | 9 pass, 0 fail |
| `bun test tests/unit/entity-readiness/animals-broiler.test.ts` | 35 pass, 0 fail (after F-03 contract update) |
| `bun test tests/unit/layer-eggs-consequences.test.ts` | 18 pass, 0 fail (after F-08 contract update) |
| `bun test tests/unit/egg-sales-readiness-v2.test.ts` | 13 pass, 0 fail |
| `bun test tests/unit/w4-poultry.test.ts` | 12 pass, 0 fail |
| `bun test tests/unit/engine/chunk-t5-poultry.test.ts` | 11 pass, 0 fail |
| `bun test tests/unit/entity-readiness/animals-broiler-consequences.test.ts` | 23 pass, 0 fail |
| `bun test tests/unit/w4-care.test.ts` | 12 pass, 0 fail |
| `bun test tests/livestock-outage-gate.test.ts` | 4 pass, 0 fail |
| `bun test tests/unit/agent-readiness-v6-body-condition-reserve.test.ts` | 17 pass, 0 fail |
| `bun test tests/unit/engine/seasonal-predation-readiness.test.ts` | 13 pass, 0 fail |
| `bun test tests/unit/entity-readiness/equipment-barn-and-machine-shed.test.ts` | 27 pass, 0 fail |
| `bun test tests/observation-alerts.test.ts` | 11 pass, 0 fail |
| `lat check` | 255 pre-existing errors; none from the edited lat sections/symbols |

### Pre-existing failures observed (not caused by, and not fixed by, this scope)

| Command | Failure | Note |
|---|---|---|
| `bun test tests/unit/engine/enh-livestock-closure.test.ts` | 15 pass, 1 fail | `runTick([livestock])` throws `ledger cash must equal the finance cash balance` at the nightly manure charge; the same failure reproduces with the new housing-upkeep block disabled. |
| `bun test tests/unit/entity-readiness/animals-layer-hen.test.ts` | 30 pass, 1 fail | LH-05 `cullQuoteForHerd` omits `welfarePremiumMultiplier` while `manage_livestock sell` applies it (quote 150 vs sale 154). |
| `bun test tests/unit/entity-readiness/workers-stockperson.test.ts` | 12 pass, 2 fail | SP-04 `PRODUCT_SPECIES_MISMATCH`, SP-07 `choreHoursReserved` — untouched code paths. |
| `bun test tests/unit/engine/agent-readiness-wave-g.test.ts` | 15 pass, 1 fail | Cow purchase `parturitionId` expectation — untouched code path. |
| `bun test tests/unit/tool-schema-parity.test.ts` | 6 pass, 1 fail | `sell_spot.lotValueCents` — untouched code path. |
| `bun test tests/golden/noop-run.test.ts` | 0 pass, 1 fail | Catalog hash changed by the F-03 `meat-chicken` price correction; golden not regenerated per scope rules. |

### Environmental note

The working tree already carried unrelated modifications when this
remediation started (e.g. `docs/reference/tools*.json`, other agents' files);
only the files listed in the Implementation status section were edited by this
task.
