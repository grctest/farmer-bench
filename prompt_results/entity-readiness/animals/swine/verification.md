# Verification

Source re-verification on 2026-12-28 against the current `src/` and `lat.md/`
tree. **No runtime probe was run** (`bun test`, check chain and model providers
were not invoked; no operator authorization for a fixed-seed dispatcher probe).

## Evidence classes

| Class | Use in this report |
|---|---|
| `source-verified` | All current status claims; direct reads of `src/` and `lat.md/` |
| `committed-artifact` | Retained test file `tests/unit/entity-readiness/animals-swine.test.ts` exists; not re-run |
| `runtime-probed` | None (not authorized) |
| `historical` | Prior resolved SW-01 note; confirmed against source, not assumed |

## Audit parameters recorded for evidence

- Seed: not re-probed (source-only). Committed swine acceptance tests use
  `const SEED = 'swine-acceptance'`.
- Ruleset: `realism_v1`; livestock detail `individual` (fixed by
  `resolveRunConfig`).
- Opening scenario: default `buildStartingState` / `createRun`; optional
  `run-config` defaults.
- Horizon: 365 days (4 phases/day, 1460 ticks).

## Anchor resolution (prompt-cited symbols)

Every prompt-cited `src/...ts#symbol` resolved in current source; line numbers
are the current definitions.

| Anchor | Present | Notes |
|---|---|---|
| `catalog/animals.ts#parseAnimalCatalog` | yes | validates unique ids + facility species |
| `catalog/schemas.ts#ANIMAL_IDS` | yes | includes `swine` |
| `engine/livestock.ts#createLivestockSystem` | yes | tick system |
| `engine/livestock-constants.ts#HERD_HOUSING_CAPS` | yes | `swine: 100` |
| `tools/livestock/registry-livestock-sales.ts#HERD_CAPACITY_CAPS` | yes | `swine: 100` |
| `engine/livestock-ration.ts#SPECIES_RATIONS` | yes | swine 4-part |
| `engine/livestock-ration.ts#evaluateRation` | yes | omission multiplier 0.45/0.7 |
| `engine/livestock-ration.ts#heatIntakeFactor` | yes | 32→38 C, levers |
| `engine/livestock-growth.ts#SPECIES_GROWTH_CURVES` | yes | swine 1.5/7/140, 120 d |
| `engine/livestock-nutrition.ts#COLOSTRUM_WINDOW_DAYS` | yes | 2 days |
| `engine/livestock-breeding.ts#BREEDING_WINDOWS` | yes | sow 240/2.5/114 |
| `engine/livestock-growth.ts#advanceReproduction` | yes | advisory only; no live caller |
| `engine/advanced-reproduction.ts#advanceReproductionNight` | yes | timed AI |
| `engine/livestock-tick.ts#advanceHerdForTick` | yes | live Night authority |
| `engine/livestock-detail-tick.ts#advanceHerdDetail` | yes | detail driver |
| `engine/livestock-disease.ts#advanceHerdDisease` | yes | infection tick |
| `engine/livestock-health.ts#recordTreatment` | yes | withdrawal clock |
| `engine/livestock-health.ts#withdrawalTicksRemaining` | yes | live gate helper |
| `engine/livestock-health.ts#feedHazardHealthFactor` | yes | consumed at tick:1467 |
| `engine/livestock-cohorts.ts#cullClassForHerd` | yes | `aged_sow` |
| `engine/livestock-processing.ts#processorDeliveryAcceptance` | yes | weight/welfare gate |
| `engine/livestock-sale-gate.ts#livestockSaleGate` | yes | shared gate |
| `engine/livestock-welfare.ts#herdWelfare` | yes | density/welfare |
| `engine/livestock-welfare.ts#transportWelfare` | yes | haul settlement |
| `engine/care.ts#CARE_TASK_SPECS` | yes | no ventilation/move chore |
| `engine/predation.ts#predationRisk` | yes | opt-in generic seam |
| `engine/observe.ts#buildObservation` | yes | |
| `engine/tick.ts#runTick` | yes | invariant check at tick:122 |
| `engine/ledger.ts#postLedgerEntry` | yes | |
| `engine/scoring.ts#scoreFarmRun` | yes | livestock NAV included |
| `engine/state/invariants.ts#assertStateInvariants` | yes | |
| `engine/livestock-movements.ts#HERD_MOVEMENT_CAP` | yes | 256 |
| `engine/livestock-breeding.ts#thiConceptionPenalty` | yes | weather-driven |
| `engine/livestock-breeding.ts#gestationLossProbability` | yes | weather-driven |
| `engine/livestock-sale-gate.ts#procedureAdjustedSaleCents` | yes | live via `cullQuoteForHerd` |

## Zero-caller / unwired symbol checks

| Symbol | Live callers in `src/` | Assessment |
|---|---|---|
| `livestockRoleForHerd` | none (tests only) | role baselines unwired |
| `resolveLivestockRoleForHerd` | none (tests only) | role baselines unwired |
| `housingCapForLivestockRole` | none (tests only) | unused |
| `baseLivestockSpeciesId` | `calibrated-livestock.ts` only | unused by tick |
| `calibratedCullProductId` | `calibrated-livestock.ts` only | sale paths use `CULL_PRODUCT_BY_SPECIES` |
| `herd.facilityId` | acquisition + housing + manure registration | **not** tick/welfare |
| `advanceReproduction` | none | advisory, documented |

## Reference-source reading

All non-test Markdown directly under `lat.md/` plus `README.md` and
`CHANGELOG.md` were read for design intent. `lat.md/tests/**` and
`lat.md/.cache/**` were excluded. Current status was derived from `src/`
first; prior `agent-readiness-v6/`, `consequences/` and earlier
`entity-readiness/` artifacts were not used to establish status.

## Arithmetic used (source-derived)

- Purchase: `purchase_price_cents_per_head` 30,000 × 1 head = 30,000¢.
- Feed: 2.5 kg/head/day × 120 d = 300 kg × 30¢/kg = 9,000¢.
- Processing gross at 140 kg, grade A, 74% dressing: 140 × 0.74 × 2.20462 =
  228.4 lb × 75¢ = **17,132¢**.
- Live cull at 140 kg, condition 3: 140 × 165¢/kg × 0.8 = **18,480¢**.
- Growth curve `weightAtAgeKg('swine', 21)` = 63.41 kg (7 kg reached at ~1.45 d).

| `lat.md/tool-plumbing.md` | yes |
| `lat.md/tools.md` | yes |
| `lat.md/livestock.md` | yes |
| `lat.md/livestock-systems.md` | yes |
| `lat.md/nutrient-herd-detail.md` | yes |
| `lat.md/compliance-trade.md` | yes |
| `lat.md/weather.md` | yes |
| `lat.md/scheduler.md` | yes |
| `lat.md/machinery-labor.md` | yes |
| `lat.md/marketing-channels.md` | yes |
| `lat.md/events-markets.md` | yes |
| `lat.md/finance.md` | yes |
| `lat.md/catalog.md` | yes |
| `lat.md/catalog-domains.md` | yes |
| `lat.md/catalog-loaders.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/enterprise-economics.md` | yes |
| `lat.md/scoring.md` | yes |
| `lat.md/invariants.md` | yes |

## Summary

- Anchors checked: 35
- Missing anchors: 0
- Zero-caller anchors: 1
- Unexported anchors: 0
- lat.md references unresolved: 0

## Implementation verification (2026-12-30)

Commands run (narrow, per-file):

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/animals-swine.test.ts` | **61 pass, 0 fail** (191 expects) |
| `bun test tests/unit/entity-readiness/animals-swine-consequences.test.ts` | **17 pass, 0 fail** (47 expects) |
| `bun test tests/unit/engine/livestock-depth-e.test.ts tests/unit/engine/housing.test.ts` | **28 pass, 0 fail** |
| `bun test tests/unit/animal-fixes-high.test.ts tests/unit/animal-fixes-critical.test.ts` | **14 pass, 0 fail** |
| `bunx biome check <22 touched source/test files>` | 0 errors (26 pre-existing warnings, 2 infos) |
| `bun run catalog` | OK (catalog hash `d2d1afd0…`) |
| `lat check` | Runs; 260 pre-existing repo-wide `@lat` failures, none from the edited `lat.md` lines or new symbols |
| scoped `tsc -p tsconfig.swine.tmp.json` | **Environment-limited**: timed out at 240 s with no output; temp config removed |

Targeted files exercised by the passing suites: `livestock-constants.ts`,
`livestock-welfare.ts`, `livestock-tick.ts`, `livestock-health.ts`,
`livestock-growth.ts`, `livestock-sale-gate.ts`, `livestock-processing.ts`,
`livestock-husbandry.ts`, `livestock-nutrition.ts`,
`calibrated-livestock.ts`, `care.ts`, `observe-alerts.ts`,
`observe-views.ts`, `observe.ts`, `tools/registry/foundation.ts`,
`tools/registry/animal-care.ts`, `tools/registry/markets.ts`,
`registry-livestock-sales.ts`, `registry-livestock.ts`,
`registry-livestock-depth.ts`, `catalog/data/animals/animals.json`, and the
two swine test files.

Two unrelated failures were observed when running shared suites touched by
parallel work: `tests/unit/engine/agent-readiness-wave-g.test.ts` (beef-cow
purchase-age expectation from a parallel catalog edit) and
`tests/unit/engine/agent-readiness-v2-crossfile.test.ts` (SP-4 curing rounding
in `value-added-processing`, not swine scope). Neither failure touches a swine
assertion.

Golden/reference artifacts were not regenerated. The swine catalog price/age
and two-stage growth curve change the inputs of noop/reference-year hashes for
runs that buy or tick swine, so those artifacts are reported as stale rather
than rewritten.
