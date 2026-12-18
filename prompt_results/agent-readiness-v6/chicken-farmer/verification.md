# Verification - chicken farmer audit

This file records what was actually checked, how, and what remains unverified. It is not a claim that the whole farm works.

## Authorization and constraints

- **Source-only audit.** Operator instruction: do not run tests, the full check chain, or a live model provider. A fixed-seed public-dispatcher probe was **not authorized**. Therefore `runtime-probed` evidence is **none**.
- No source, test, catalog, configuration or `lat.md/` file was modified.
- `plans/` and `deferred/` were not read.
- The prior v6 chicken-farmer report was consulted at `/tmp/opencode/agent-readiness-v6-archive/chicken-farmer/` **only after** the current-source findings below were formed, as a historical lead. Its ids are referenced only as prior leads.

## Persona parameters recorded

| Parameter | Value |
|---|---|
| Seed | `chicken-farmer-audit-2026` (recorded; no run executed) |
| Ruleset | `realism_v1` (sole ruleset; `src/farmbench/engine/run-config.ts#resolveRunConfig`) |
| Opening | `standard` (`src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`; `src/farmbench/engine/scenario.ts#buildStartingState`): 60 layers `H-001` at day 126, 10,000,000c cash, 2,000 kg layer ration, 1,000 kg straw bedding, no poultry cycle |
| Horizon | 365 days / 1,460 ticks / 4 phases per day (`src/farmbench/core/calendar.ts`) |
| Livestock detail | `individual` (default; `resolveLivestockDetail`) |

## Method

1. Read the design map (list below) before touching code.
2. Re-derived behavior from current source, starting at tool entries -> `availableToolsForState` -> `validateToolArgs`/`normalizeToolArgKeys` -> handler -> engine mutation -> Night pass -> observation -> ledger/scoring -> invariants.
3. Searched for callers of each named helper (a helper with no caller is not an implemented loop).
4. Checked success and rejection paths, schema parity, caller-controlled values, units and integer quantities, id uniqueness, phase/horizon boundaries, once-only settlement and persistence across ticks.
5. Labelled every claim. No runtime claim was made.

## Design documents consulted

Read during this session (directly under `lat.md/`, plus root files):

`lat.md/lat.md`, `tools.md`, `tool-catalog.md`, `tool-plumbing.md`, `tool-domains.md`, `livestock.md`, `livestock-systems.md`, `nutrient-herd-detail.md`, `environmental-systems.md`, `machinery-labor.md`, `compliance-trade.md`, `marketing-channels.md`, `events-markets.md`, `finance.md`, `finance-night.md`, `simulation.md`, `state-model.md`, `state-seams.md`, `invariants.md`, `scheduler.md`, `scoring.md`, `community-welfare.md`, `architecture.md`, `design-decisions.md`, `glossary.md`, `provenance-integrity.md`, and the named sections of `runner-scripts.md`, `validity-evidence.md`, `error-model.md`, `validity.md`.

`lat.md/tests/**` and `lat.md/.cache/**` were excluded. The remaining lat.md pages (flowers, apiary internals, spatial internals, web client, etc.) were not read line-by-line because they sit outside the chicken-farmer seam; a repository-wide grep for `poultry|hatchery|molt|broiler|spent hen|layer program` was run to catch any poultry-relevant statement in them, and the hits were confined to the pages already read plus test specs.

## Symbol verification table (section 4 of the prompt)

| Symbol | Status | Evidence |
|---|---|---|
| `src/farmbench/tools/registry/poultry.ts#poultryToolEntries` | Verified: one `manage_poultry` registration at order 94.93, phase `M/A/E`, no input schema, six actions, exhaustive switch with a `VALIDATION_ERROR` default | source-verified |
| `src/farmbench/engine/poultry.ts#registerPoultryCycle` | Verified: species gate, `ALREADY_CONTAINED`, seeded laying batch backdated 126 days with age offset, 500-egg incubator, `moltCount: 0` | source-verified |
| `src/farmbench/engine/poultry.ts#advanceHatcheryNight` | Verified: 21-day set-ordinal window, seeded fertility/contamination on the `hatchery` stream, phase transition, `HATCH_COMPLETE`; live caller `labor-system.ts` line 537 | source-verified |
| `src/farmbench/engine/poultry.ts#advanceLayerProgramNight` | Verified: rearing -> laying at 126 / finish at 63, molt recovery at 45 days with +4 shell, broiler age stamp; live caller `labor-system.ts` line 538 | source-verified |
| `src/farmbench/engine/poultry.ts#layerProductionFactor` | Verified: `layingHead = min(head, batch birds)` and a `<= 1` multiplier; consumed by `livestock-tick-helpers.ts#herdSufficiency` (line 371) and `observe-alerts.ts` (line 4242) | source-verified; defect CHK-01 |
| `src/farmbench/engine/labor-system.ts#createLaborSystem` | Verified: `runNightDomainPasses` runs on every Night phase and calls the hatchery/layer passes; it is not gated on owner presence or crew | source-verified |
| `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock` | Verified: handler -> followups -> husbandry -> depth dispatch, direct-chore cap applied to successful care actions | source-verified |
| `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock` | Verified: species cap first, structure headroom second, minimum flock, starter reserves, balanced ledger, genetics rows, high-water id; never writes `poultryCycle` | source-verified; defect CHK-04 |
| `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries` | Verified: ten entries including `husbandry_task`, `process_livestock`, `cull_livestock`, `euthanize_livestock`, `rehome_livestock`, `manage_dairy` | source-verified; defects CHK-03, CHK-10 |
| `src/farmbench/tools/registry/species-husbandry.ts#speciesHusbandryToolEntries` | Verified: four entries (`register_species_detail`, `perform_species_chore`, `get_species_status`, `dispose_contaminated_eggs`) | source-verified; defects CHK-09, CHK-17 |
| `src/farmbench/tools/registry/predation.ts#predationToolEntries` | Verified: one `manage_predation` registration, no schema, register/install/assign_guardian/dispose/risk/hygiene/status | source-verified; CHK-12 |
| `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` | Verified: caller prices rejected, lot holds, lineage withdrawal, residue once-key, milk/honey/egg gates, head removal only for the matching cull product, egg/dozen divisor | source-verified |
| `src/farmbench/tools/livestock/registry-livestock-sales.ts#speciesForLivestockProduct` | Verified: `eggs`/`spent-hens` -> layer, `meat-chicken` -> broiler, honey exempt | source-verified |
| `src/farmbench/tools/registry/markets.ts#marketsToolEntries` | Verified: `sell_product` routes livestock products to `sellLivestockProduct`; `send_to_processing` is a separate carcass-delivery path | source-verified; CHK-03 |
| `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` | Verified: clinical sick > standstill > quarantine > material vector > control zone > withdrawal > deadstock > certificate > broiler maturity; evasion fine posted last; every outlet traced calls it or the shared lot gate | source-verified |
| `src/farmbench/engine/state/invariants-livestock.ts#assertPoultryState` | Verified: 12-batch cap, unique ids, phase/kind enums, non-negative counts, `hatched <= eggsSet`, photoperiod 8-18, broiler age stamp; no batch-vs-head check | source-verified; CHK-16 |
| `src/farmbench/engine/state/invariants-livestock.ts#assertPredationState` | Verified: 24 events / 8 controls, valid ids, bounded bedding/pests, no walk stamp on an empty herd, unique guardian refs | source-verified |
| `src/farmbench/engine/observe.ts#buildObservation` | Verified: publishes `poultryNextActions` when non-empty; herd detail carries `poultryBatches`, `eggLay`, `flock`; alert fan-in merges both poultry producers | source-verified; CHK-12 |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | Verified: refuses a closed ledger, validates entries, requires debits == credits, monotonic `POST-` ids | source-verified |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | Verified: both NAV bases, `bankruptcyReason` authority, terminal basis rule, livestock NAV through `zone-observability#livestockNavValueCents`, feed reserve bucket | source-verified |
| `src/farmbench/engine/poultry.ts#INCUBATION_DAYS` (21) | Live in `advanceHatcheryNight` and `poultryAlerts` | source-verified |
| `src/farmbench/engine/poultry.ts#PULLET_REARING_DAYS` (126) | Live in registration backdate, `advanceLayerProgramNight`, `layerAgeFactor`, `poultryFlockObservation` | source-verified |
| `src/farmbench/engine/poultry.ts#BROILER_GROWOUT_DAYS` (63) | Live in `advanceLayerProgramNight`; the sale gate separately reads `SPECIES_GROWTH_CURVES.broiler.daysToMarket` (63) | source-verified |
| `src/farmbench/engine/calibrated-livestock.ts#SPECIES_LIFECYCLE_BASELINES` | Layer and broiler rows exist. FCR is live (`calibratedFeedConversionRatio` in `livestock-tick.ts` line 1528 and `livestock-health.ts` line 397); broiler daily mortality is live via `livestock-health.ts#cohortDailyMortalityRate`; manure days are live in `manure-storage.ts` line 532. `survivorsAfterDays` is used only inside `calibratedLivestockProjection`, which has no caller - advisory, as the docs state | source-verified |
| `src/farmbench/engine/livestock-reserves.ts#reserveCoverageDays` | Live through `reserveQualityReport` (`foundation.ts` line 384, `observe-alerts.ts` line 4156, `livestock-ration.ts` line 1562) and internally | source-verified |
| `src/farmbench/engine/livestock-reserves.ts#dailyMortality` | Live in `livestock-tick-helpers.ts#settleMortality` (line 448) | source-verified |
| `src/farmbench/engine/housing.ts#checkHousingCapacity` | Live in `buyLivestock`, `placeChicks` and the housing tools; returns `HOUSING_FULL` | source-verified |

## Additional live-caller checks

| Helper | Caller status |
|---|---|
| `poultry.ts#poultryNextActions` | Live: `foundation.ts` line 1335, `observe-views.ts` line 5064, `observe.ts` lines 4002/4481 |
| `poultry.ts#poultryFlockObservation` | Live: `observe-alerts.ts` line 4243 |
| `poultry.ts#poultryAlerts` | Live: `observe-views.ts` line 5063; status maps ids only |
| `poultry.ts#floorEggDegradationFor` / `#broodinessSuppressionFor` / `#collectableEggUnits` | Live: `species-husbandry.ts#floorEggNightPatch` and collection paths |
| `livestock-sale-gate.ts#procedureAdjustedSaleCents` | Live only in `registry-livestock.ts#cullQuoteForHerd` and `#sellLivestock` (processor delivery reaches it through `cullQuoteForHerd` for beef/dairy; layer/broiler processor delivery does not) |
| `automation-effects.ts#EGG_CENTS_PER_DOZEN` | Live: species chore lot valuation and automated egg collection |

## Evidence inventory (source read)

Engine: `poultry.ts`, `livestock.ts`, `livestock-tick.ts`, `livestock-tick-helpers.ts`, `livestock-reserves.ts`, `livestock-sale-gate.ts`, `livestock-movements.ts`, `livestock-value.ts`, `livestock-cohorts.ts`, `livestock-breeding.ts`, `livestock-growth.ts`, `livestock-health.ts`, `livestock-processing.ts`, `herd-work.ts`, `care.ts`, `housing.ts`, `species-husbandry.ts`, `predation.ts`, `calibrated-livestock.ts`, `automation-effects.ts`, `profit-opportunities.ts`, `market-sale-paths.ts`, `grade-discounts.ts`, `animal-enterprises.ts`, `ledger.ts`, `scoring.ts`, `observe.ts` (selected), `observe-views.ts` (selected), `observe-alerts.ts` (selected), `labor-system.ts` (selected), `systems.ts`.
Tools: `registry/poultry.ts`, `registry/foundation.ts`, `registry/profit-levers.ts`, `registry/species-husbandry.ts`, `registry/predation.ts`, `registry/animal-care.ts` (selected), `registry/markets.ts` (selected), `registry/inputs.ts`, `registry/herd-health.ts`, `livestock/livestock.ts`, `livestock/registry-livestock.ts` (selected), `livestock/registry-livestock-sales.ts`, `livestock/registry-livestock-husbandry.ts` (selected), `livestock/registry-livestock-followups.ts` (selected), `livestock/registry-livestock-parasites.ts` (selected), `livestock/registry-livestock-depth.ts` (selected), `registry-types.ts`, `registry.ts`, `runner/tool-validation.ts`.
Catalogs: `products/livestock.json`, `products/feed.json`, `products/bedding.json`, `animals/animals.json`.

## Coverage gaps and what runtime alone could settle

- Actual 365-day egg totals, mortality and cash for the persona (no run).
- Whether the hatch pipeline can be kept under 12 batches across a full season with real timing.
- Whether the observation/prompt budget keeps the poultry alerts visible after truncation.
- Whether the year-365 rollover preserves every batch, pickup and scheduled item in practice (source uses absolute ordinals, but only a run observes it).
- Whether the economic asymmetry in CHK-01/CHK-03 actually changes a fixed-seed ranking (arithmetic says yes; no run).

## Self-check against the section-3 gates

| Gate | Result |
|---|---|
| Exposed | Pass for every named tool: one registration each, correct domain/phase, no placeholders. `manage_poultry`/`manage_predation`/`manage_livestock` have no hand-written schema (permissive dispatch), which is a documented rollout state. |
| Reachable | Pass with friction: livestock mutation tools are herd-gated; poultry tools are always visible; the registered layer programme is reachable but economically dominated. |
| Executed | Pass: handlers mutate persisted state; hatchery/layer Night passes have a live caller; work orders are not required for these direct chores. |
| Effective | **Partial**: the registered layer programme cannot raise output; molt never resets; restocks do not enroll; processing over-values meat. |
| Observable/recoverable | Mostly pass: gate codes are specific and paired with enabling tools; several poultry/predation alerts lack tools and status drops them. |
| Settled/durable | Pass from source: balanced ledger, once-keys for evasion/residue fines, invariants wired, NAV includes livestock/feed/inventory; no run observed. |
| Repeatable/economical | Technical repeatability exists from source; **economic result not established** (no poultry-only fixed-seed margin, no probe). |

**Overall verdict: Partially functional.** Technical support: yes. Economic result: not established.
