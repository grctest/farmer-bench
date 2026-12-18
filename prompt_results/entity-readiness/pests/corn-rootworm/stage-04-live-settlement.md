# Stage 4 — Live settlement path

**Verdict: Partially functional.** `advancePestPressure` and `diseaseInfectionPressure` are genuinely live and reach persisted crop quality; the rootworm *profile's* own loss factor does not reach the harvested lot's pest value factor on corn.

## Complete trace

- **Public tool/action + schema.** No direct "settle pest" tool; the live path is reached indirectly through `agronomy.ts#createAgronomySystem` during `runTick` and `crop-completion-harvest.ts#applyHarvestCompletion` through `harvest_crop` work orders (`field-work.ts`, `registry-work-orders.ts`). `[S]`
- **Registration / availability.** `runTick` asserts the exact system set and deterministic order (`tick.ts#runTick:83–119`, `#assertSameSystemSet:127–141`). `[S]`
- **Handler.** `agronomy.ts:1650–1755`: per field, `pestPressureComponents(...)` (live `advancePestPressure` at `pests.ts:940`), `settledProfile = profileForCropState(...)`, `pestQ = fieldPestQuality(...)` which folds `pestQuality(pressure)` and `pestQualityFloor(profile, outbreak)` into `stand.cumulativeQuality`. `[S]`
- **Engine mutation.** `pestPressureComponents` → `advancePestPressure` bounded accrual; `fieldPestQuality` → daily quality product. `infectionPressure` persisted from `crop-zones.ts:1931–1946` via `diseaseInfectionPressure`. `[S]`
- **Scheduler / Night.** Agronomy runs every phase; Night stamps `field.cropQuality.settledPestProfileId` (`agronomy.ts:2066–2080`) and settles `weedCompletionCharges` (`agronomy.ts:2213–2226`). Harvest completion settles the lot (`crop-completion-harvest.ts:1348–1398`, `harvestToInventory` at 1407+). `[S]`
- **Persisted state / invariants.** `stand.cumulativeQuality`, `stand.infectionPressure`, `field.cropQuality.settledPestProfileId`, lot `valueCents`/`settledValueFactor`; invariants in `state/invariants.ts` (work-order id uniqueness, resistance via `fieldMoaResistance` at 714, pest quality sum at 1185). `[S]`
- **Observation / alert.** `observe-views.ts#harvestExplainView` mirrors harvest settlement helpers; `pestObservationAlerts` threshold alert. `[S]`
- **Ledger / NAV.** Treatment charges post once via `weedCompletionCharges` → `settleAgronomyCharges` (`agronomy.ts:2213–2231`); harvested lot `valueCents` feeds `computeNav` (`scoring.ts:773`). `[S]`
- **Exact source symbols.** `agronomy.ts#pestPressureComponents`, `#fieldPestQuality`, `#createAgronomySystem`, `#weedCompletionCharges`; `pests.ts#advancePestPressure`, `#diseaseInfectionPressure`, `#sclerotiniaDiseasePressure`; `crop-zones.ts:1903–1946`; `crop-completion-harvest.ts:1348–1398`. `[S]`

## Rootworm-specific verdict

- The live insect pressure **does** change `stand.cumulativeQuality` through `fieldPestQuality`. `[S]`
- However, `pestPressureComponents` seeds weeds above insects (CRW-01), so `max(weeds, insects, disease)` — and the quality floor from `pestQualityFloor(selectedProfile)` — are governed by `waterhemp` (weed, max loss 0.30), not `corn_rootworm` (0.25). Rootworm pressure is numerically present but is never the binding channel on corn. `[S]`
- At harvest, `pestValueFactor` (`crop-completion-harvest.ts:1358–1366`) is computed **only** when `diseasePressure > 0` and the settlement profile is not a disease; on a dry corn stand `diseasePressure = 0`, so the factor is 1. On a wet stand, `diseasePressure > 0` makes the disease profile (`gray_leaf_spot`) win, so `settlementProfile.kind === 'disease'` forces the factor to 1, or the persisted `waterhemp` id wins and a weed profile prices a disease pressure. In no branch does `corn_rootworm` price the lot. `[S]`
- `sclerotiniaDiseasePressure` is only applied to `dry_bean`/`sunflower` (`crop-completion-harvest.ts:305–312`) — correctly out of scope for corn rootworm. `[S]`

## Evidence matrix

| Gate | Evidence | Class | Result |
|---|---|---|---|
| Executed — live `advancePestPressure` | `pests.ts:87–116`; `agronomy.ts:940` | S | Pass |
| Executed — `diseaseInfectionPressure` | `crop-zones.ts:1934` → `stand.infectionPressure` | S | Pass (disease guild) |
| Effective — persisted quality | `agronomy.ts#fieldPestQuality:1021–1108` | S | Partial — weed channel binds (CRW-01) |
| Effective — lot value factor | `crop-completion-harvest.ts:1358–1398` | S | **Fail (CRW-01)** — rootworm factor never applied |
| Settled — treatment charge | `agronomy.ts:776–841, 2213–2231` | S | Pass (2,600¢ charged by guild) |
| Scheduler/Night | `tick.ts#runTick`; `agronomy.ts:2066–2080` | S | Pass |

## Regression scenarios

- **Positive:** with an insect-only pressure stand, the harvested corn lot carries `settledPestProfileId = corn_rootworm` and a `valueFactor` derived from `pestSettlementEconomics({profile: corn_rootworm, pressure})`.
- **Negative:** current dry-corn run shows `pestValueFactor = 1` and a `waterhemp` settled id despite rootworm pressure > 0 (proves the misattribution).
