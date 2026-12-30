# Verification

Re-verification on 2026-12-28 against the current `src/` and `lat.md/` tree. Evidence classes: `source-verified`, `runtime-probed` (fixed seed `1`), `unit-test`.

## Anchor resolution

| Anchor | File present | Symbol present | Notes |
|---|---|---|---|
| `src/farmbench/engine/calibrated-livestock.ts#apiaryWinterSurvivors` | yes | yes | used by `bees.ts` notice text only (advisory) |
| `src/farmbench/engine/calibrated-livestock.ts#CALIBRATED_APIARY` | yes | yes | drives `winterLossFraction` |
| `src/farmbench/engine/calibrated-livestock.ts#normalizeCalibratedSpeciesId` | yes | yes | present |
| `src/farmbench/engine/calibrated-livestock.ts#winterLossFraction` | yes | yes | live per-colony loss |
| `src/farmbench/engine/bees.ts#createApiarySystem` | yes | yes | live tick; day-365 winter loss, queen checkpoints |
| `src/farmbench/engine/bees.ts#winterFeedRationKg` | yes | yes | returns calibrated 60 lb ration |
| `src/farmbench/engine/bees.ts#DROUGHT_DEARTH_SEVERITY` | yes | yes | present |
| `src/farmbench/engine/operational-rule-helpers.ts#beeFeedTicksRemaining` | yes | yes | shared ETA helper |
| `src/farmbench/engine/bees-winter-storage.ts#settleApiaryWinterAndStorage` | yes | yes | day-60/day-365 settlement, starvation |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | publishes `ApiaryObservation` |
| `src/farmbench/engine/observe.ts#ApiaryObservation` | yes | yes | queen status, winter risk, reserves |
| `src/farmbench/engine/observe-alerts.ts` | yes | n/a | alerts include `apiaryAlerts` via `observe-views.ts` |
| `src/farmbench/engine/apiary-quality.ts#apiaryObservationProjection` | yes | yes | winter risk/forage read model |
| `src/farmbench/engine/bees.ts#deriveWinterRisk` | yes | yes | see finding F5 (queenless missing) |
| `src/farmbench/tools/livestock/registry-livestock-bees.ts#manageBees` | yes | yes | dispatcher |
| `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesFeed` | yes | yes | feed tool |
| `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesTreat` | yes | yes | Varroa treatment tool |
| `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesRequeue` | yes | yes | requeening tool |
| `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesSplit` | yes | yes | split tool |
| `src/farmbench/tools/livestock/registry-apiary-harvest.ts#harvestApiaryHoney` | yes | yes | missing lot traceability (F1) |
| `src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts` | yes | yes | offers/accept/settle |
| `src/farmbench/tools/livestock/bees.ts#beesToolEntries` | yes | yes | `get_bee_treatment_guard` |
| `src/farmbench/tools/registry/foundation.ts#get_apiary_quality` | yes | yes | orientation read |
| `src/farmbench/catalog/data/apiary/apiary.json#colony` | yes | yes | queen/mite/winter config |

## lat.md references resolved

- `lat.md/livestock.md` — resolved (Apiary, winter ration, shared apiary gates)
- `lat.md/nutrient-herd-detail.md` — resolved
- `lat.md/community-welfare.md` — resolved
- supporting non-test docs read: `README.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/scoring.md`, `lat.md/finance.md`, `lat.md/weather.md`, `lat.md/environmental-systems.md`, `lat.md/season-workflows.md`, `lat.md/state-model.md`

## Unit tests executed

```text
bun test tests/unit/engine/bees-w7-environmental.test.ts tests/apiary-economics.test.ts \
  tests/unit/engine/apiary-calibrated-forage.test.ts \
  tests/unit/engine/apiary-hive-management.test.ts \
  tests/unit/engine/apiary-varroa-treatment.test.ts \
  tests/unit/engine/enh-apiary-colony-loss.test.ts

48 pass / 4 fail (288 expect() calls)
```

Failures (all `accept_contract` without a `fieldId`):

- `apiary economics: contract fees and settlement risk > acceptance posts a once-only booking deposit and Night does not double charge`
- `apiary economics: contract fees and settlement risk > settlementRisk is priced into the fee factor deterministically`
- `hive-move task shape > paid pollination without a stand plan is refused until briefed`
- `apiary colony loss and persisted contracts > an accepted contract whose colonies die is cancelled with one deposit refund`

## Runtime probes executed (seed `1`, apiary-only)

All probes invoked real tool handlers via `findTool(name).invoke(state, args, { catalog, seed })` and the real `createApiarySystem` for each tick. The full 16-system runner was timed at ~2 s/tick, so probes isolated the apiary system rather than paying ~50 minutes per scenario.

| Probe | Key observed result |
|---|---|
| Orientation | `get_apiary_quality`: health 80, pop 20,000, honey 0, mite 0.1, queenright, feedEta null, winterRisk medium. `buildObservation.apiary[0]` includes reserves, starvation, winter risk. |
| Day-60 feed deficit | Unfed colony: deficit 8.7 kg → health 100→68, pop 20,000→12,545 at day 60 night; deficit reset 0. |
| Winter loss + profit | Managed (fed + treated) 3/4 survivors, health 100, mite 0.08, apiary value 51,273c, NAV −70,883c; neglected 2/4 survivors, health 0, mite 1.0, value 0c, NAV −104,000c. |
| Queen checkpoints | 30 colonies: queenless 0 @ day 30, 2 @ day 120, 5 @ day 240. Requeen → `recovering`, 25 days → `queenright`, pop 2,801→4,418. |
| Varroa timing | Untreated: health 100→0 by day 260, mite→1.00. Treated day 210: health 100, mite 0.08 at day 365. Treated day 300: health recovers to 100 by day 365. |
| Harvest / treatment | Harvest 4.74 kg → 0.21 kg remaining; `treat` → `LABEL_VIOLATION`. `force: true` sets farm-wide residue flag; subsequent honey sale blocked. |
| Harvest / sale | `sell_product honey_extracted` → `TRACEABILITY_INCOMPLETE` (no lot origin). |
| Contract | `accept_contract` requires `fieldId`; with it, `direction: "internal"`, no deposit, settlement `nightPayableCents = 0`. |
| Two-year spring | Managed year-1 day-150 survivors health 100, honey 4.4/2.9 kg; neglected survivors health 0. |
| Split | With a `colony-split` lot: parent/daughter 7,500 pop each, syrup 5/5 kg, daughter `queenless`. |

## State invariant check

- Runtime probes that ran the full `endPhase` path (first probe) validated on Night close; the apiary-only probes do not invoke the invariant hub, so they are behaviour probes rather than invariant-gate evidence.
- `tests/unit/engine/enh-apiary-colony-loss.test.ts` confirmed `assertStateInvariants` accepts a settled contract keeping departed colony ids and rejects an accepted contract naming a missing colony (1 pass, 1 fail on the unrelated acceptance fixture).
