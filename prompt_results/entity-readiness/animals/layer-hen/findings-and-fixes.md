# Findings and fixes

Re-derived on 2026-12-28 from the current tree for
`prompts/plan-prompt/animals-01-layer-hen.md`.

Method: static source verification. Evidence class `source-verified` only.
No runtime probe was performed, so no finding asserts runtime success.

| Id | Severity | Finding | Fix | Positive regression | Negative regression |
|---|---|---|---|---|---|
| L-F1 | High | Natural poultry HPAI (`POULTRY_HPAI_ANNUAL_RISK`) sets `disease.severity = 1` and a 6.2-mile zone in `advanceHerdDisease`, but nothing zeroes production or invokes depopulation. `CALIBRATED_DISEASE_RESPONSE.poultryHpai.depopulate` is only read by `depopulationPlan`. An infected flock keeps accruing `productUnits` until the agent reports/depopulates. | In `engine/livestock-tick.ts#advanceHerdForTick` / `productUnitsPerHead`, when `herd.disease?.pathogen === 'high_path_ai'` return `0` product units; and in `advanceHerdDisease` (or the Night pass) drive depopulation when `poultryHpai.depopulate && severity >= 1` (either auto-remove with indemnity or raise a hard depopulation order flag). | Seed with a forced HPAI outbreak: flock `productUnits` stops accruing and the herd is depopulated with a 50% value indemnity posted once. | Seed with a clean flock: no HPAI disease, lay continues at 0.85/head/day, no indemnity posted. |
| L-F2 | Medium | The poultry lifecycle is opt-in: a purchased layer herd has no `poultryCycle` until `manage_poultry action=register`. Until then `layerProductionFactor` is not used and photoperiod, age curve, molt and `poultryFlockObservation` are inactive; the flat 0.85/head/day accrual masks the gap. | Auto-seed `poultryCycle` for `layer` (and `broiler`) in `buyLivestock` when `speciesId === 'layer'` (calling `registerPoultryCycle`), or document and surface the opt-in as the only path from `get_livestock_guide`. | Buy 60 layers → `poultryCycle` present; observation publishes photoperiod/`daysToMolt` and `layerProductionFactor` drives lay. | Buy 60 layers with no register call → lifecycle state absent (assert documented behavior); negative test for "no lifecycle until register". |
| L-F3 | Medium | `layerFeedIndex(cropDay)` is consumed only by the `manage_livestock action=feed` cost path (`registry-livestock.ts` ~932/1099), not inside `advanceHerdForTick`. Seasonal feed-cost drift is therefore not realized unless the agent feeds via that action. | Apply `layerFeedIndex` to the nightly feed cost/reserve valuation in `advanceHerdForTick` (or document that the index is an explicit purchase-time price only). | Feed a layer flock at winter day 15 vs summer day ~197: feed cost differs by ~12% (1.06 vs 0.94). | Feed in the same season at the same day: cost identical, no seasonal drift. |
| L-F4 | Medium | `poultryFlockObservation.daysToMolt` returns `0` for any `laying` batch (meaning "in lay"), and `enablingAction` is `manage_poultry action=molt` whenever `daysToMolt === 0 && moltRecoveryRemaining === 0`. This conflates "laying" with "molt due" and can mislead an agent into molting a fresh flock. | Give `daysToMolt` `null` while laying (or a true remaining-lay horizon) and only offer `manage_poultry action=molt` after a documented lay horizon; keep `moltRecoveryRemaining` for an active molt. | Freshly registered layer: `daysToMolt` is null/positive horizon and `enablingAction` is `manage_poultry action=status`, not `molt`. | Laying batch at molt threshold: `enablingAction` offers `molt` and `moltRecoveryRemaining` is positive during recovery. |
| L-F5 | Medium | The severity-1 natural HPAI draw feeds only the generic `diseasePenalties` path; there is no explicit HPAI mortality surge, so the catastrophic case is milder than the calibrated response implies. | In `settleMortality`/`diseasePenalties`, when `pathogen === 'high_path_ai' && severity >= 1` apply a documented acute HPAI mortality share (calibrated) instead of the generic 14-day quarantine curve. | Forced HPAI outbreak causes the published acute mortality/depopulation path. | Non-HPAI respiratory disease keeps the existing generic penalty unchanged. |
| L-F6 | Low | Prompt anchor drift: `callVetLivestock` is defined and exported in `src/farmbench/engine/livestock/call-vet.ts` and imported into `registry-livestock-husbandry.ts` (mapped to `call_vet`), not exported from that registry file. | No code fix; correct the audit anchor (or re-export if a stable registry symbol is desired). | `manage_livestock action=call_vet` resolves to `callVetLivestock` and charges 8,000c. | Unknown action returns a specific validation error. |
| L-F7 | Low | `survivorsAfterDays` has no live caller outside `cohortSurvivorProjection` (re-exported from `engine/livestock.ts`); mortality arithmetic is advisory. The live baseline mortality is `dailyMortality`'s 0.0002 + extras. | Either wire `survivorsAfterDays` into a status projection or mark it clearly advisory in `calibrated-livestock.ts`. | Status readout uses the live tick mortality and matches `dailyMortality`. | Advisory helper is not used to price or score NAV. |
| L-F8 | Low | Observation `dailyOutput` is catalogue-derived (`dailyOutputBasis: 'catalogue-reference'`), not persisted tick output. | If settlement/reading must reflect persisted output, source `dailyOutput` from `productUnits`/`eggsPerHenPerDay` when a cycle exists (already partly done in `eggLay`). | Observation `eggLay.eggsPerHenPerDay` reflects persisted `layerProductionFactor`. | Catalogue-reference row stays labelled as advisory, not settlement input. |
| L-F9 | Low | A layer herd bought with `housing: 'range'` earns the 1.12 egg premium through `eggHousingPremiumMultiplier` even when no paddock/range siting is bound to the herd (facility absent). | In `eggHousingPremiumMultiplier` (or `buyLivestock`), require a bound range facility/paddock (or `herd.housing === 'range'` with a recorded range siting) before granting the premium; otherwise treat as confinement. | Range herd with a bound range facility earns 1.12. | `housing: 'range'` with no range siting prices at 1.0 (confinement). |

## Cross-cutting regression scenarios

- **Over-cap purchase**: buy 1,500 layer head, then another 1 → `HOUSING_CAP_EXCEEDED`, no ledger, no head change.
- **Stale bedding (>7 days)**: `bedding` chore then skip 8+ days → health penalty applied and `stale bedding` welfare issue.
- **Active withdrawal sale**: treat then `sell`/`sell_product` eggs → `WITHDRAWAL_BLOCKED`/`WITHDRAWAL_ACTIVE`, no cash.
- **HPAI**: forced outbreak → control zone blocks sales; report/depopulate pays once.
- **Fixed-seed 365-day run**: start 60 layers, register, feed layer-ration, range housing, collect/sell eggs daily, cull at ≥400d → assert invariants and NAV non-throwing (not executed in this pass).

---

## Implementation status (2026-12-30)

Source-first re-check performed against the current tree before editing. All
findings are now implemented/verified (or verified already-resolved in the
current tree). No finding remains blocked or deferred.

| Id | Severity | Status | Changed files / symbols | Evidence |
|---|---|---|---|---|
| L-F1 | High | Implemented and verified | `engine/livestock-tick-helpers.ts#productUnitsPerHead` returns 0 on `high_path_ai`; `engine/livestock.ts#autoDepopulatePoultryHpai` runs in the Night pass; `engine/livestock-tick-helpers.ts#diseasePenalties` adds the acute HPAI surge; `engine/calibrated-livestock.ts#CALIBRATED_DISEASE_RESPONSE.poultryHpai.acuteMortalityPerDay` | `bun test tests/unit/entity-readiness/animals-layer-hen.test.ts`: `L-F1 HPAI stops production and auto-depopulates` (3/3); `bun test tests/unit/entity-readiness/animals-broiler-consequences.test.ts`: updated `live tick gates the natural draw and HPAI depopulation on the run config` (23/23) |
| L-F2 | Medium | Implemented and verified | `engine/poultry.ts#ensurePoultryCycleForPurchase`; `tools/livestock/registry-livestock-sales.ts#buyLivestock` calls it; restocks add head to the active laying batch | `bun test tests/unit/entity-readiness/animals-layer-hen.test.ts`: `L-F2 buying a layer seeds the lifecycle seam` (2/2) |
| L-F3 | Medium | Implemented and verified | `tools/livestock/registry-livestock.ts#feedLivestock` no longer marks reserve value; `engine/livestock-tick.ts#finalizeHerdTick` applies `layerFeedIndex(day)` to the nightly feed expense | `bun test tests/unit/entity-readiness/animals-layer-hen.test.ts`: `L-F3 layerFeedIndex reaches the nightly feed expense` (2/2) |
| L-F4 | Medium | Already implemented in current tree; verified | `engine/poultry.ts#poultryFlockObservation` (uses `LAY_MOLT_RECOMMENDED_AGE_DAYS` and `moltRecoveryRemaining`) | `bun test tests/unit/engine/poultry.test.ts -t "healthy young layers point to status"` and `bun test tests/unit/engine/poultry.test.ts` (18/18 after fixing a guard in this change) |
| L-F5 | Medium | Implemented and verified | `engine/calibrated-livestock.ts#CALIBRATED_DISEASE_RESPONSE.poultryHpai.acuteMortalityPerDay = 0.5`; `engine/livestock-tick-helpers.ts#diseasePenalties` applies it on severity-1 HPAI and emits `HPAI_MORTALITY_SURGE`; non-HPAI path unchanged | `bun test tests/unit/entity-readiness/animals-layer-hen.test.ts`: `acute HPAI mortality surge is explicit; non-HPAI keeps the generic penalty` |
| L-F6 | Low | Already resolved in current tree; verified | `tools/livestock/registry-livestock-husbandry.ts` re-exports `callVetLivestock` from `engine/livestock/call-vet.ts` (mapped to `call_vet`) | `bun test tests/unit/entity-readiness/animals-layer-hen.test.ts`: `the husbandry registry re-exports callVetLivestock for the call_vet action` |
| L-F7 | Low | Already resolved in current tree; verified | `tools/registry/foundation.ts#get_herd_status` publishes `survivorProjection` via `cohortSurvivorProjection` → `survivorsAfterDays` with `advisoryOnly: true` | `bun test tests/helper-wiring.test.ts -t "survivor projection"` (2/2) |
| L-F8 | Low | Implemented and verified | `engine/observe-alerts.ts#herdDecisionProjection` derives `dailyOutput` from `layerProductionFactor` when a poultry cycle exists (`dailyOutputBasis: 'poultry-cycle'`) | `bun test tests/unit/entity-readiness/animals-layer-hen.test.ts`: `L-F8 observation dailyOutput follows the persisted poultry cycle`; `bun test tests/observation-alerts.test.ts` (11/11 after updating the stale catalogue-reference assertion) |
| L-F9 | Low | Implemented and verified | `engine/housing.ts#eggPremiumHousingKindForHerd`; `engine/egg-pricing.ts#eggHousingPremiumMultiplier` / `#eggGradeForHerd`; `engine/observe-alerts.ts`, `engine/species-husbandry.ts#eggChoreGrade`, `tools/livestock/registry-livestock.ts#eggLotGrade` use the sited kind | `bun test tests/unit/entity-readiness/animals-layer-hen.test.ts`: `LH-01` (sited vs unsited), `LH-09`; `tests/unit/animal-fixes-high.test.ts`; `tests/unit/egg-sales-readiness-v2.test.ts`; `tests/unit/r45b-agent3-egg-projection.test.ts` |

### Intentional behavior changes

- Poultry HPAI is no longer a passive flag: the natural draw zeroes output and
  the Night pass auto-depopulates the flock with the calibrated 50% indemnity,
  write-off and farm-level 6.2-mile control zone.
- Buying a layer/broiler now auto-seeds the poultry lifecycle; an explicit
  `manage_poultry action=register` remains idempotently refused (`ALREADY_CONTAINED`)
  for an already-seeded flock and is still the path for an opening/unregistered
  herd.
- Layer ration feed cost is now seasonal at Night consumption rather than in
  the reserve's book value (the reserve stays at inventory cost, so NAV is not
  marked up by the index).
- An unsited `housing: 'range'` flag no longer earns the 1.12 egg premium or the
  free-range grade label; a bound range facility or paddock is required.
- The `dailyOutput` observation row for a registered layer now reports the
  persisted lay rate with basis `poultry-cycle`.

### Pre-existing / unrelated observations

- The pre-existing acceptance test `LH-05` `a caller cannot upgrade the class nor
  set its own price` in `tests/unit/entity-readiness/animals-layer-hen.test.ts`
  fails (`expected 150, received 154`) because the live sale applies the welfare
  premium while `cullQuoteForHerd` does not. That code path was not touched by
  this implementation and is outside L-F1–L-F9.
- `lat check` runs but reports 256 pre-existing repo-wide test-coverage and
  leading-paragraph errors unrelated to the changed sections (the edited
  `lat.md` sections no longer appear in the error list).
- Golden/reference artifacts (`docs/reference/*`, `docs/golden/*`) were not
  regenerated per the no-refresh instruction. Correct behavior changes above
  (layer feed expense seasonality, auto-seeded poultry cycles, HPAI
  depopulation) can shift fixed-seed reference outputs; comparability should be
  re-established by a deliberate golden regeneration in a separate pass.
