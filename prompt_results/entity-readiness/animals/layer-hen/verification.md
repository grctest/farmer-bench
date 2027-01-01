# Verification

Static re-verification on 2026-12-28 against the current `src/` and `lat.md/`
tree. No runtime probe was run. Evidence class: `source-verified`.

## Source symbol anchors (40)

| # | Anchor | File | Symbol | Exported | Notes |
|---|---|---|---|---|---|
| 1 | `catalog/animals.ts#parseAnimalCatalog` | yes | yes | yes | validates + dedupes animal ids |
| 2 | `tools/livestock/registry-livestock-sales.ts#buyLivestock` | yes | yes | yes | acquisition handler |
| 3 | `…registry-livestock-sales.ts#HERD_CAPACITY_CAPS` | yes | yes | yes | `layer: 1500` |
| 4 | `engine/livestock-constants.ts#HERD_HOUSING_CAPS` | yes | yes | yes | `layer: 1500` |
| 5 | `engine/livestock-ration.ts#SPECIES_RATIONS` | yes | yes | yes | `layer.required: ['layer-ration']` |
| 6 | `engine/livestock-ration.ts#evaluateRation` | yes | yes | yes | completeness / substitute / outputMultiplier |
| 7 | `engine/livestock-ration.ts#rationSwitchPenalty` | yes | yes | yes | 7-day acidosis window |
| 8 | `engine/livestock-ration.ts#heatIntakeFactor` | yes | yes | yes | 32C onset, floor 0.35 |
| 9 | `engine/livestock-tick.ts#advanceHerdForTick` | yes | yes | yes | daily tick herd mutation |
| 10 | `engine/livestock-detail-tick.ts#advanceHerdDetail` | yes | yes | yes | per-head detail advance |
| 11 | `engine/poultry.ts#setIncubatorEggs` | yes | yes | yes | 21-day incubation |
| 12 | `engine/poultry.ts#advanceHatcheryNight` | yes | yes | yes | night hatch roll |
| 13 | `engine/poultry.ts#placeChicks` | yes | yes | yes | head placement + cap |
| 14 | `engine/poultry.ts#advanceLayerProgramNight` | yes | yes | yes | rearing→laying + molt recovery |
| 15 | `engine/poultry.ts#layerProductionFactor` | yes | yes | yes | laying head / multiplier |
| 16 | `engine/poultry.ts#startForcedMolt` | yes | yes | yes | 45-day recovery, 2,500c |
| 17 | `engine/livestock-growth.ts#SPECIES_GROWTH_CURVES` | yes | yes | yes | layer 0.04→2.0 kg / 126d |
| 18 | `engine/livestock-growth.ts#weightAtAgeKg` | yes | yes | yes | Gompertz curve |
| 19 | `engine/calibrated-livestock.ts#SPECIES_LIFECYCLE_BASELINES` | yes | yes | yes | layer 540d / 0.0002 / 0.025 |
| 20 | `engine/calibrated-livestock.ts#survivorsAfterDays` | yes | yes | yes | advisory only (L-F7) |
| 21 | `engine/livestock-cohorts.ts#cullClassForHerd` | yes | yes | yes | spent_hen at ≥400d / cond≤2 / health<70 |
| 22 | `engine/livestock-sale-gate.ts#livestockSaleGate` | yes | yes | yes | shared sale gate |
| 23 | `engine/livestock-processing.ts#processorDeliveryAcceptance` | yes | yes | yes | processor gate |
| 24 | `engine/livestock-health.ts#recordTreatment` | yes | yes | yes | treatment record |
| 25 | `engine/livestock-health.ts#withdrawalTicksRemaining` | yes | yes | yes | withdrawal clock |
| 26 | `engine/livestock-disease.ts#advanceHerdDisease` | yes | yes | yes | disease progression + HPAI draw |
| 27 | `engine/livestock-welfare.ts#herdWelfare` | yes | yes | yes | welfare report |
| 28 | `tools/livestock/registry-livestock-husbandry.ts#callVetLivestock` | yes | import only | no (defined/exported in `engine/livestock/call-vet.ts`) | mapped to `call_vet` at line ~1628; anchor drift (L-F6) |
| 29 | `engine/care.ts#CARE_TASK_SPECS` | yes | yes | yes | care task catalogue |
| 30 | `engine/routine-husbandry.ts#ROUTINE_PROCEDURES` | yes | yes | yes | procedures incl. layer `tag_id` |
| 31 | `engine/predation.ts#predationRisk` | yes | yes | yes | range predation risk |
| 32 | `engine/observe.ts#buildObservation` | yes | yes | yes | observation builder |
| 33 | `engine/tick.ts#runTick` | yes | yes | yes | phase tick kernel |
| 34 | `engine/ledger.ts#postLedgerEntry` | yes | yes | yes | double-entry ledger |
| 35 | `engine/scoring.ts#scoreFarmRun` | yes | yes | yes | NAV / liquidation score |
| 36 | `engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | full invariant hub |
| 37 | `engine/poultry.ts#poultryFlockObservation` | yes | yes | yes | live via `herdDecisionProjection` |
| 38 | `engine/observe-alerts.ts#herdDecisionProjection` | yes | yes | yes | herd observation projection |
| 39 | `engine/automation-effects.ts#EGG_CENTS_PER_DOZEN` | yes | yes | yes | catalog-derived, 320 fallback |
| 40 | `engine/species-husbandry.ts#SPECIES_CHORES` | yes | yes | yes | includes `collect_eggs` |

## Source files cited (present)

`catalog/animals.ts`, `catalog/data/animals/animals.json`,
`catalog/data/products/livestock.json`, `engine/animal-enterprises.ts`,
`engine/automation-effects.ts`, `engine/calibrated-livestock.ts`,
`engine/care.ts`, `engine/food-safety.ts`, `engine/housing.ts`,
`engine/ledger.ts`, `engine/livestock-cohorts.ts`,
`engine/livestock-constants.ts`, `engine/livestock-detail-tick.ts`,
`engine/livestock-disease.ts`, `engine/livestock-growth.ts`,
`engine/livestock-health.ts`, `engine/livestock-husbandry.ts`,
`engine/livestock-processing.ts`, `engine/livestock-ration.ts`,
`engine/livestock-reportable.ts`, `engine/livestock-reserves.ts`,
`engine/livestock-sale-gate.ts`, `engine/livestock-tick.ts`,
`engine/livestock-tick-helpers.ts`, `engine/livestock-welfare.ts`,
`engine/livestock/call-vet.ts`, `engine/manure-application.ts`,
`engine/manure-storage.ts`, `engine/observe-alerts.ts`, `engine/observe.ts`,
`engine/predation.ts`, `engine/poultry.ts`, `engine/routine-husbandry.ts`,
`engine/scoring.ts`, `engine/species-husbandry.ts`, `engine/tick.ts`,
`engine/state/invariants.ts`, `engine/state/invariants-livestock.ts`,
`tools/livestock/livestock.ts`, `tools/livestock/registry-livestock.ts`,
`tools/livestock/registry-livestock-sales.ts`,
`tools/livestock/registry-livestock-followups.ts`,
`tools/livestock/registry-livestock-husbandry.ts`,
`tools/registry/poultry.ts`, `tools/registry/manure.ts`,
`tools/registry/manure-storage.ts`, `tools/registry/species-husbandry.ts`,
`tools/registry/animal-care.ts`, `tools/registry/registry.ts`,
`engine/labor-system.ts`.

## lat.md references (all resolved)

`lat.md/lat.md`, `lat.md/livestock.md`, `lat.md/livestock-systems.md`,
`lat.md/nutrient-herd-detail.md`, `lat.md/catalog.md`,
`lat.md/catalog-loaders.md`, `lat.md/catalog-domains.md`,
`lat.md/weather.md`, `lat.md/scheduler.md`, `lat.md/machinery-labor.md`,
`lat.md/marketing-channels.md`, `lat.md/events-markets.md`,
`lat.md/finance.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`,
`lat.md/tool-plumbing.md`, `lat.md/tools.md`.

## Summary

- Anchors checked: 40
- Missing files/symbols: 0
- Definition-site mismatch: 1 (`callVetLivestock`, L-F6 — import, not local export)
- lat.md references unresolved: 0
- Runtime probes: 0 (no operator authorization)
- Evidence class: `source-verified` only

---

## Post-implementation verification (2026-12-30)

All commands below were run against the fixed working tree.

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/animals-layer-hen.test.ts` | 30 pass / 1 fail — the single failure is the pre-existing, unrelated `LH-05` `cullQuoteForHerd` vs welfare-adjusted sale price (`expected 150, received 154`); all new `L-F1`, `L-F2`, `L-F3`, `L-F5`, `L-F6` and `L-F8` tests pass |
| `bun test tests/unit/entity-readiness/animals-layer-hen.test.ts -t "L-F"` | 8 pass / 0 fail |
| `bun test tests/unit/entity-readiness/animals-broiler-consequences.test.ts` | 23 pass / 0 fail (updated F-05 live tick contract now asserts HPAI depopulation) |
| `bun test tests/unit/engine/poultry.test.ts` | 18 pass / 0 fail (covers L-F4 `daysToMolt`/molt cue) |
| `bun test tests/observation-alerts.test.ts` | 11 pass / 0 fail (updated L-F8 persisted-basis expectation) |
| `bun test tests/unit/animal-fixes-high.test.ts` | 8 pass / 0 fail (L-F9 sited vs unsited range premium) |
| `bun test tests/unit/egg-sales-readiness-v2.test.ts tests/unit/r45b-agent3-egg-projection.test.ts` | 14 pass / 0 fail |
| `bun test tests/unit/w1-buy-livestock.test.ts tests/unit/w4-poultry.test.ts` | 16 pass / 0 fail |
| `bun test tests/unit/entity-readiness/animals-broiler.test.ts tests/unit/layer-eggs-consequences.test.ts` | 53 pass / 0 fail |
| `bun test tests/helper-wiring.test.ts -t "survivor projection"` | 2 pass / 0 fail (L-F7 advisory projection) |
| `bunx biome check <16 touched files>` | 0 errors, 19 pre-existing warnings |
| Scoped `bunx tsc -p <temp tsconfig including touched src/tests> --noEmit` | exit 0 |
| `bun run lat check` | exit 1 on 256 pre-existing repo-wide errors (missing test-section refs and one pre-existing `lat.md/tool-plumbing.md` leading-paragraph length); none of the three edited `lat.md` sections appears in the errors |

### New regression coverage

- `L-F1`/`L-F5`: infected layer accrues 0 product units; Night tick auto-depopulates with one 50% indemnity posting, a write-off, a `DEPOPULATION_ORDER` notice and a farm-level HPAI control zone; acute HPAI mortality is explicit while non-HPAI keeps the generic curve.
- `L-F2`: buying a layer creates a laying poultry cycle; restocking extends the laying batch head.
- `L-F3`: a winter layer tick charges more feed expense than a summer tick; the feed action leaves reserve value at inventory cost while reporting the seasonal index.
- `L-F8`: a registered layer's observation `dailyOutput` uses the persisted cycle lay multiplier and `poultry-cycle` basis.
- `L-F9`: a bound free-range facility earns 1.12 and free-range grade; an unsited `housing: 'range'` flag prices as confinement (1.0) and grades `A`.

No golden/reference artifacts were regenerated. Layer feed-seasonality, auto-seeded
poultry cycles and HPAI depopulation can shift fixed-seed reference outputs; that
comparability impact is recorded in `findings-and-fixes.md`.
