# Verification and method

## Evidence classes

| Label | Meaning here |
|---|---|
| **source-verified** | Read from current source in this workspace (file and symbol cited). |
| **committed-artifact** | A checked-in test or document asserts it; it is dated evidence, not proof today's binary behaves the same. |
| **runtime-probed** | Executed through the public dispatcher with a recorded seed. **None in this audit.** |
| **historical** | Prior report notes (e.g. the SH-02/SH-04 notes in the prompt). Used only as leads. |

## Fixed context

| Knob | Value |
|---|---|
| Seed | engine default `farmbench` |
| Ruleset | `realism_v1` |
| Livestock detail | `individual` |
| Opening | `standard` |
| Horizon | 365 days (1,460 ticks) |

## What was done

1. Read the design docs directly under `lat.md/` relevant to this entity (livestock, livestock-systems, nutrient-herd-detail, catalog, catalog-loaders, catalog-domains, weather, scheduler, machinery-labor, marketing-channels, events-markets, finance, tool-catalog, tool-domains, tool-plumbing, tools, simulation, scoring, invariants, state-model, error-model, design-decisions, season-workflows, community-welfare, engine-support), plus `README.md` and `CHANGELOG.md`, and the `prompts/plan-prompt/README.md`.
2. Loaded the sheep catalog row and confirmed identity, units, price, feed, water, manure, products and gestation (`src/farmbench/catalog/data/animals/animals.json:78-94`).
3. Traced the sheep path through the tool registry, handlers, engine modules, Night tick, observation, ledger, scoring and invariant hub, using the exact symbols named in the prompt.
4. Read the committed sheep tests for what is already pinned: `tests/unit/entity-readiness/animals-sheep.test.ts` (552 lines), `tests/unit/engine/enh-sheep-shear.test.ts` (207 lines), plus the names of the copper, ration, manure and livestock suites.

## What was not done (and why)

- **No `bun test` and no full check chain** — prohibited by the audit contract.
- **No live model provider run** — prohibited.
- **No fixed-seed 365-day public-dispatcher probe** — optional only with explicit operator authorization, which was not given. Consequently no document claims technical or economic success at runtime, and profitability is reported as not established.
- **No source, test, catalog, config or `lat.md/` edits** — the audit only wrote under `prompt_results/entity-readiness/animals/sheep/`.

## Prompt-reconciliation notes

- The task said to read `/tmp/opencode/plan-prompt-instructions.md`; that file does not exist on this machine (`find /` returned nothing). The assigned prompt file `prompts/plan-prompt/animals-05-sheep.md` carries the full contract inline, and its README carries the shared contract, so the audit followed those.
- Every symbol named in section 4 of the prompt exists in current source: `parseAnimalCatalog`, `createLivestockSystem`, `HERD_CAPACITY_CAPS`, `HERD_HOUSING_CAPS`, `SPECIES_RATIONS`, `evaluateRation`, `rationSwitchPenalty`, `heatIntakeFactor`, `advanceHerdForTick`, `advanceHerdDetail`, `BREEDING_WINDOWS`, `advanceHerdGestation`, `selectionIndex`, `inbreedingCoefficient`, `SPECIES_GROWTH_CURVES`, `weightAtAgeKg`, `cullClassForHerd`, `livestockSaleGate`, `processorDeliveryAcceptance`, `recordTreatment`, `withdrawalTicksRemaining`, `advanceHerdDisease`, `herdWelfare`, `callVetLivestock`, `CARE_TASK_SPECS`, `ROUTINE_PROCEDURES`, `predationRisk`, `buildObservation`, `runTick`, `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants`.
- The prompt's "Current implementation notes" were checked rather than trusted: the copper pre-feed alert is live (resolved), the 8-head minimum and species cap are live (refuted), the 147-day gestation agrees (resolved), and the missing pre-purchase siting disclosure is still open (SHEEP-04).

## Stage verdicts

| Stage | Verdict | Findings |
|---|---|---|
| 01 Identity, catalog, acquisition | Fully functional (acquisition); partial identity | SHEEP-01 |
| 02 Housing and siting | Partially functional | SHEEP-04, SHEEP-12 |
| 03 Ration and nutrition | Partially functional | SHEEP-08 |
| 04 Weather and thermal | Partially functional | SHEEP-05 |
| 05 Health and biosecurity | Functional (Low gap) | SHEEP-13 |
| 06 Breeding and lifecycle | Partially functional | SHEEP-03, SHEEP-06, SHEEP-14 |
| 07 Daily chores | Functional (Medium parity gap) | SHEEP-09 |
| 08 Products and quality | Partially functional | SHEEP-07, SHEEP-10 |
| 09 Sell and cull | Partially functional | SHEEP-02, SHEEP-11 |
| 10 Manure and byproducts | Functional (Low gap) | SHEEP-15 |
| 11 Death and disposal | Functional, weakened by SHEEP-08 | SHEEP-08 |
| 12 Profit, invariants, repeatability | Technically partial; economics not established | SHEEP-01, SHEEP-02 |

## Confidence and limits

- Source readings can prove impossibilities (e.g. a zero growth cap) and dead constants (no consumer), but cannot prove a dispatcher path succeeds at runtime.
- Tests were read, not executed, so their pass/fail status today is unknown.
- The catalog and engine numbers cited are as of this workspace checkout; the `CHANGELOG.md` shows active development, so future edits may move them.
