# Verification - broiler

## Run identity for all reasoning

| Item | Value |
|---|---|
| Seed | `farmbench` (the literal default used by source helpers; no run executed) |
| Ruleset | `realism_v1` (`src/farmbench/engine/run-config.ts#resolveRunConfig`) |
| Livestock detail | `individual` (`src/farmbench/engine/run-config.ts#resolveLivestockDetail`) |
| Opening scenario | canonical opening: herd `H-001` 60 layers, 10,000,000 cash cents, 40 leased acres, no broiler |
| Horizon | 365 days, 1,460 ticks, 4 phases/day |
| Probe authorization | none; **no runtime probe was performed** |

Evidence classes: **source-verified** = read in current `src/`; **committed-artifact** = shipped JSON/Markdown/CHANGELOG; **historical** = prior report only; **runtime-probed** = none.

## Method

1. Read the assigned prompt and the instruction file.
2. Read the current design docs: `lat.md/livestock.md`, `livestock-systems.md`, `nutrient-herd-detail.md`, `weather.md`, `catalog.md`, `catalog-loaders.md`, `catalog-domains.md`, `scheduler.md`, `marketing-channels.md`, `finance.md`, `tool-catalog.md`, `tool-domains.md`, plus root `README.md` and the livestock entries in `CHANGELOG.md`.
3. Traced the broiler path in source from `TOOL_REGISTRY`/`availableToolsForState` through handler -> engine mutation -> Night caller -> observation -> ledger/scoring -> invariants, with exact symbols recorded in each stage document.
4. Reimplemented only the published arithmetic (growth ceiling, FCR gain, dressing, prices) in a throwaway calculation to check feasibility. No project code was executed and no test was run.
5. Consulted prior reports only afterwards, to keep finding IDs stable; each prior finding was re-derived from current source before being kept.

## Prompt-named symbols checked against current source

| Prompt reference | Current source | Status |
|---|---|---|
| `src/farmbench/catalog/animals.ts#parseAnimalCatalog` | present | verified |
| `src/farmbench/engine/livestock.ts#createLivestockSystem` | present | verified |
| `src/farmbench/tools/livestock/registry-livestock-sales.ts#HERD_CAPACITY_CAPS` | present (with `HERD_MIN_CAPACITY_CAPS`) | verified |
| `src/farmbench/engine/livestock-constants.ts#HERD_HOUSING_CAPS` | present | verified |
| `src/farmbench/engine/livestock-ration.ts#SPECIES_RATIONS`, `#evaluateRation`, `#rationSwitchPenalty`, `#heatIntakeFactor` | present | verified |
| `src/farmbench/engine/livestock-ration.ts#BROILER_PHASES` | present (21/42/10,000) | verified |
| `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` | present | verified |
| `src/farmbench/engine/livestock-detail-tick.ts#advanceHerdDetail` | present | verified |
| `src/farmbench/engine/poultry.ts#setIncubatorEggs`, `#advanceHatcheryNight`, `#placeChicks` | present | verified |
| `src/farmbench/engine/livestock-growth.ts#SPECIES_GROWTH_CURVES`, `#weightAtAgeKg` | present | verified |
| `src/farmbench/engine/livestock-cohorts.ts#cullClassForHerd` | present | verified |
| `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` | present | verified |
| `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance` | present | verified |
| `src/farmbench/engine/livestock-health.ts#recordTreatment`, `#withdrawalTicksRemaining` | present | verified |
| `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` | present | verified |
| `src/farmbench/engine/livestock-welfare.ts#herdWelfare` | present | verified |
| `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#callVetLivestock` | **not defined there**: `callVetLivestock` is defined in `src/farmbench/engine/livestock/call-vet.ts` and imported/wired by `registry-livestock-husbandry.ts` as action `call_vet` | location drift recorded (Low) |
| `src/farmbench/engine/care.ts#CARE_TASK_SPECS` | present | verified |
| `src/farmbench/engine/routine-husbandry.ts#ROUTINE_PROCEDURES` | present | verified |
| `src/farmbench/engine/predation.ts#predationRisk` | present | verified |
| `src/farmbench/engine/observe.ts#buildObservation` | present | verified |
| `src/farmbench/engine/tick.ts#runTick` | present | verified |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | present | verified |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | present | verified |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | present | verified |

## What is established

- **Established by source read**: the broiler catalog identity, the 300-2,500 buy bounds, the 2,500 housing denominator, the 21/42-day engine phase boundary, the starter/grower/finisher SKUs, the 63-day curve at 3.5 kg, the 21-day hatch, the 63-day grow-out constant, the state-derived meat-chicken grade, the shared sale gate and withdrawal chain, and the manure/storage plumbing.
- **Established by arithmetic**: the live tick reaches 3.15 kg at ~day 51 and 3.5 kg at ~day 57 from 0.04 kg at 0.11 kg feed/day, FCR 1.8, under the exact `cohortGrowthPotentialKg`/`dailyGainCeilingKg` formulas; the processor and live/lot outlets differ by ~39% at the same weight (BR-10); the processor path is approximately break-even at catalog prices before mortality.
- **Established by committed artifact**: catalog prices and identities in `src/farmbench/catalog/data/animals/animals.json`, `products/feed.json` and `products/livestock.json`; the planning-prose phase drift recorded as BR-F01 in `docs/issue-registry.json`.

## What is not established

- **Not verified (no runtime probe authorized)**: any actual dispatcher success, tick outcome, hatch, growth trajectory, disease draw, HPAI event, sale, or NAV result. The source can prove a defect or an arithmetic impossibility; it cannot prove a path succeeds.
- **Not run**: `bun test`, the check chain, the reference/golden artifacts, any live model provider.
- **No fixed-seed broiler year exists in this report.** Economics are labelled source-derived arithmetic.
- Prior reports' committed reference claims (e.g. "unprofitable on all published seeds") are **historical** and were not re-read as current proof.

## Known limitations of this report

- The audit is source-first and static; seeded randomness (weather, disease draws, hatch fertility) means outcome distributions are not established.
- Per-head claims above 2,500 head are bounded by the sentinel design in `src/farmbench/engine/livestock-cohorts.ts#ensureIndividuals`; at exactly 2,500 the full table applies.
- The analysis reasons about a single-standard seed; it does not claim seed 1 or generic reference profitability proves or disproves the enterprise.
