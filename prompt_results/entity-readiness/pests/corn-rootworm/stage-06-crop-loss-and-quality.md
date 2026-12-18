# Stage 6 — Crop loss and quality

**Verdict: Not functional for rootworm-attributable loss.** Corn/corn_early lots and yields do change with pest pressure, but the binding channel is the seeded weed (`waterhemp`) or, on wet stands, the disease (`gray_leaf_spot`). A severe `corn_rootworm` outbreak does not visibly lower grade or bushels *as rootworm*, and the lot's pest `valueFactor` never uses the rootworm profile.

## Complete trace

- **Public tool/action + schema.** `harvest_crop` work order (`field-work.ts` order 18–19); `get_field_status`, `get_observation` for grade/quality reads (`observability.ts`, `observe.ts`); `observe-views.ts#harvestExplainView` yield-limiter block. `[S]`
- **Registration / availability.** `harvest_crop` phase `M/A/E` with closed-window gate; read tools phase `'*'`. `[S]`
- **Handler.** `applyHarvestCompletion` (`crop-completion-harvest.ts`): computes `blightPressure`, `diseasePressure` (1095–1236), `settlementProfile` (1348–1357), `pestValueFactor` (1358–1366), `settledValueFactor` product (1367–1379), `pestEconomics` (1389–1398), then `harvestToInventory` (1407+) which mints the lot with `valueCents`/grade. `[S]`
- **Engine mutation.** `stand.cumulativeQuality` (from `agronomy.ts#fieldPestQuality`) → `biologicalYield`/`harvestedYield` (`yield.ts`), and `quality.valueFactor`/`gradingFactor` → lot `settledValueFactor` (`crop-quality.ts#harvestQualityOverlay`, `harvest.ts#harvestGrade`). `[S]`
- **Scheduler / Night.** Harvest completion is a work-order completion settled via `crop-completion.ts#applyCropWorkOrderCompletion` / `crop-completion-harvest.ts`; harvest summaries persist via `harvest-summary.ts#upsertHarvestSummary`; invariants `assertHarvestSummaryState` from `state/invariants.ts`. `[S]`
- **Persisted state / invariants.** Lot `valueCents`, `settledValueFactor`, `grade`, `bushels`/`quantity`; `field.cropQuality.settledPestProfileId`; harvest summary rows (field/crop/year key). `[S]`
- **Observation / alert.** `harvestExplainView` publishes settlement limiters plus the advisory rootworm DD band; sale desks publish per-factor reasons (CHANGELOG). `[S]`
- **Ledger / NAV.** Lot book value → `computeNav` (`scoring.ts:773`); sale paths `market-sale-paths.ts#settledLotPriceCents` use the graded lot value, with caller price keys ignored. `[S]`
- **Exact source symbols.** `crop-completion-harvest.ts:1190–1213, 1348–1398`; `agronomy.ts#fieldPestQuality:1021–1108`; `pests.ts#pestQuality`, `#pestQualityFloor`, `#pestSettledValueFactor`, `#pestSettlementEconomics`. `[S]`

## Why rootworm loss does not reach the lot

1. **Per-tick path:** `fieldPestQuality` computes `Math.max(floor, pestQuality(pressure))` where `pestQuality = 1 − max(weeds, insects, disease)` (`pests.ts:277–285`). Seeds guarantee `weeds > insects` (CRW-01), so rootworm's insect channel is always below the weed ceiling and never binds. `pestQualityFloor(profile, outbreak)` uses the *selected profile* (`waterhemp`, max loss 0.30), not rootworm's 0.25. `[S]`
2. **Harvest value-factor path:** `pestValueFactor` is 1 whenever `diseasePressure ≤ 0` (`crop-completion-harvest.ts:1358–1362`); dry corn has `diseasePressure = 0`. When `diseasePressure > 0`, `profileForCropState` picks the disease profile, and `kind === 'disease'` again forces 1. The rootworm profile is never the argument to `pestSettledValueFactor` for corn. `[S]`
3. **Treatment path:** an insecticide does not reduce the weed-bound quality (CRW-03), so even a "saved" rootworm crop shows no bushel/grade delta attributable to rootworm. `[S]`
4. **Sale outlets:** whatever *is* on the lot (weed/disease-driven value factor) is consumed uniformly at `settledLotPriceCents` and every outlet's refusal gate; the rootworm-specific loss is simply absent from the lot, so it cannot be settled at any outlet. `[S]`

## Evidence matrix

| Gate | Evidence | Class | Result |
|---|---|---|---|
| Effective — yield changes with pressure | `agronomy.ts#fieldPestQuality`; `yield.ts#biologicalYield` | S | Pass (weed-driven) |
| Effective — rootworm loss reaches lot | `crop-completion-harvest.ts:1358–1398` | S | **Fail (CRW-01)** |
| Severe outbreak lowers grade/bushels | `pests.ts#pestQualityFloor` + `fieldPestQuality` outbreak flag | S | Partial — generic (+0.25) floor, wrong profile |
| Settled at every sale outlet | `market-sale-paths.ts#settledLotPriceCents` | S | Pass for lot truth; rootworm truth absent |
| Snapshot/NAV includes lot | `scoring.ts:773, 1490` | S | Pass |

## Regression scenarios

- **Positive:** a severe rootworm outbreak on corn lowers the harvested lot's `valueFactor` and bushels by a rootworm-derived amount, and a successful insecticide restores them; sale outlets pay the restored grade.
- **Negative (current):** identical corn fields with and without rootworm-effective treatment show no rootworm-attributable bushel/grade difference; the lot carries a `waterhemp` settled id and `pestValueFactor = 1`.
