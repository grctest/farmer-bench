# Gate 4 — Propagating

**Verdict: Partially functional (source-verified).** Blight/solanaceous pressure
reaches the next stand and harvest lot; a refused or bruised lot reaches every
buyer through the same `settledLotPriceCents` truth. Spread into a shared cellar
and an unharvested-field legacy do not propagate (F1, F6).

## Trace tuple

| Element | Value |
|---|---|
| Public tool/action + schema | `harvest_field` · `sell_spot` · `sell_direct` · `settle_specialty_contract` · `store_root_crop` · `process_harvest_lot` |
| Registration/availability predicate | `TOOL_REGISTRY`; `settle_specialty_contract` phase `M/A/E`; `sell_direct` requires channel supporting crop |
| Handler | `applyHarvestCompletion`, `sellSpot`, `settleSpecialtyContract`, `storeRootCrop`, `processHarvestLot` |
| Engine mutation | `solanaceousSuccessorPressure`, `harvestQualityOverlay`, `lotQualityPricingInputs`, `settledLotPriceCents`, `postharvestProduceGrade` |
| Scheduler/Night caller | `scheduler/index.ts#applyCropWorkOrderCompletion`; `agronomy.ts` Night; `tick.ts#runTick` |
| Persisted state | `field.fieldHistory` (potato record), `lot.storageQuality.diseasePressure`, `lot.grade`, `field.plowRequiredNext`, `state.finance.cashCents`, `state.ledger` |
| Observation/alert | `crop:spray_window`; `crop:handling_risk`; `crop:plow_obligation` |
| Recovery action | `spray_field`, `till`, `stone_pick`, `process_harvest_lot`, `terminate_crop` |
| Buyer/disposal gate | `potatoOutletGradeDecision` (specialty), `GRADE_DISCOUNTS`, `settledLotPriceCents` (bruise caps + `rootStorageSettlementDock`), `refusedSaleDisposal` |
| Ledger/NAV settlement | `postLedgerEntry` sale/disposal; `computeNav`; `assertStateInvariants` |
| Exact source symbol + evidence class | `engine/crop-quality.ts#solanaceousSuccessorPressure`, `#rotationPathogenPressure`, `#harvestQualityOverlay`, `engine/market-sale-paths.ts#settledLotPriceCents`, `#potatoOutletGradeDecision` — **source-verified** |

## Evidence

- **Rotation pressure** — `rotationPathogenPressure` groups hosts by
  `ROTATION_PATHOGEN_HOST_GROUPS` (only `potato` is `solanaceae` today) and
  accumulates per-season pressure capped at 1. `solanaceousSuccessorPressure`
  sums sidecar-season pressure over the last 4 years, capped at 1, and
  `applyHarvestCompletion` folds `0.5 × successorPressure` into the harvest
  blight pressure via `Math.max`. **source-verified.**
- **Field** — `potatoBlightPressure` also adds a `priorPotatoSeasons` rotation
  component (+0.08/season, cap 0.25) so a potato-after-potato field starts the
  next season hotter. **source-verified.**
- **Lot** — the harvest lot inherits `diseasePressure` from the blight
  calculation; grade/storability are written from it. **source-verified.**
- **Buyer propagation** — all outlets read the same `lotQualityPricingInputs`
  + `settledLotPriceCents`: bruise ≥ 25 → `sample`, bruise ≥ 10 → `US No. 2`,
  `rootStorageSettlementDock` = `max(storageLossPct, conditionDock + cellarRotPct)`
  capped 0.6, and `GRADE_DISCOUNTS` (US No. 2 = 0.02, sample = 0.15). A
  `NO_CONTRACT` refusal fires for potato at `sell_spot` without a forward
  contract. **source-verified.**

## Gaps

- **F1:** an unharvested potato leaves no `fieldHistory` row, so no rotation
  pressure propagates into the next season.
- **F6:** a bruised/wet potato lot does not propagate rot into neighbouring
  lots in the same cellar (`binMixingSpoilageShare` is grain-only).
- **F7:** the specialty outlet refusal matrix (`processor` refuses sample,
  `food_hub`/`direct_csa` discount sample) is enforced only on
  `settle_specialty_contract`, not on generic channels.
- **F2:** a post-harvest grading line can upgrade a sample lot to grade `A`,
  which flows to generic outlets (`GRADE_DISCOUNTS['A'] = 0`) and is refused as
  "unknown" at specialty outlets; either way the grade truth is laundered.
