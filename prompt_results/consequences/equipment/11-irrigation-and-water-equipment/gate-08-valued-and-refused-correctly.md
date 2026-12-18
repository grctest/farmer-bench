# Gate 8 - Valued and refused correctly

Every crop/water-dependent outlet must consume the same persisted moisture,
drought-damage and safety truth; no caller label or weaker outlet may launder
it. All rows are **source-verified** unless marked.

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `irrigate_field`, `schedule_irrigation`, `sell_spot`, `donate`, `sell_product`, `sell_structure`, `sell_machine`, `manage_livestock water`, `get_water_status` |
| Registration/availability predicate | Phase-gated; sale outlets require lots/standing |
| Handler | `field-work-irrigation-gates.ts#assertIrrigationOrderGates`, `markets-tool-sell-spot.ts`, `community.ts`, `structures.ts`, `machinery.ts`, `registry-livestock.ts` |
| Engine mutation | `water-rights.ts#checkIrrigationFeasibility`, `#resolveIrrigationCallerInputs`, `#droughtOutletLotBlock`, `#ignoredWaterOutletArgs`; `food-safety.ts#sharedOutletLotBlock`; `market-sale-paths.ts#settledLotPriceCents` |
| Scheduler/Night caller | Settlement at sale and at irrigation completion |
| Persisted state | Right/well, field moisture, lot grade/quality, structure/machine condition, herd water quality |
| Observation/alert | `WATER_CALLER_INPUT_IGNORED`, `droughtOutletAdvisory` in `get_water_status`/`sell_spot`/community |
| Recovery action | Irrigate before harvest; test water; sell at a shared outlet |
| Buyer/disposal gate | Spot/direct/elevator/donation/feed/salvage/collateral |
| Ledger/NAV settlement | Lot settlement, structure/machine auction settlement, water-right NAV |
| Exact source symbol | `src/farmbench/engine/water-rights.ts#droughtOutletLotBlock` |
| Evidence class | source-verified |

**Verdict: PARTIAL.** Caller overrides on irrigation inputs are correctly
refused/echoed, but the drought outlet gate is advisory only, so N8 laundering
is possible.

## Refusals that are correct

- Order-time: `NO_WATER_RIGHT`, `WATER_RIGHT_ACREAGE_EXCEEDED`,
  `WATER_RIGHT_EXCEEDED`, `WELL_CAPACITY_EXCEEDED`, `PIPE_BURST_ACTIVE`,
  `SOIL_SATURATED`, `BELOW_WILTING_POINT`, plus `IRRIGATION_ASSET_FAILED` for a
  failed well/pump [source-verified
  `water-rights.ts#checkIrrigationFeasibility`,
  `field-work-irrigation-gates.ts#assertIrrigationOrderGates`].
- Completion: `WATER_RIGHT_EXPIRED` and `NO_WATER_RIGHT` fail the order with a
  notice naming `buy_water_right` [source-verified
  `water-rights.ts#applyIrrigateCompletion`].
- Caller irrigation keys are echoed, not settled:
  `WATER_CALLER_INPUT_HANDLING` classifies moisture as advisory, VRI factor as
  refused outside 0.5-1.5, permit as refused without permit, depth as repriced
  and clamped, grade/price as refused, pivot uniformity and growth stage as
  refused (persisted values win through `resolveIrrigationAuthority`), and a
  `WATER_CALLER_INPUT_IGNORED` notice lists the keys [source-verified].
- Sale outlets refuse caller grade/price/buyer keys through
  `ignoredLotOutletArgs` and the shared `sharedOutletLotBlock`; a refused lot
  pays zero and reports a disposal path (`refusedLotDisposal`) [source-verified].

## Valuation / laundering defects

1. **The drought outlet gate is advisory only.** `droughtOutletLotBlock`
   computes `grade`, `dockFactor` (up to a 50% dock) and `payableMultiplier`, but
   the only callers are `resolveDroughtOutlets` reads in `get_water_status`,
   `sell_spot` and `community` responses. No settlement path consumes
   `payableMultiplier`; the spot sale prices the lot from its persisted grade
   through `market-sale-paths.ts#settledLotPriceCents` regardless. A
   drought-damaged lot can therefore route to an alternate buyer/donation with
   the same grade and no dock, exactly the N8 bypass. `droughtLotGradeCeiling`
   has no settlement caller either.
2. **Setbacks are caller-written.** `set_field_setbacks` accepts caller
   `distanceToWaterM/WellM/HouseM` (bounded 0-1,000 m) and persists them on the
   field; `fieldWaterSetbackCheck` then decides breach and the 0.7 efficacy
   factor from those persisted values. A caller can avoid a setback breach by
   recording a larger distance, and the gate has no independent measurement.
3. **Water-right NAV is flat.** `scoring.ts#waterRightCapitalCents` prices any
   unexpired right at 1,000c/acre, ignoring source, annual limit and
   curtailment; an expired right drops to zero only at the year boundary.
4. **Livestock contamination is modelled, crop/source contamination is not.**
   `waterQualityFromTest` and `drinkableWaterShare` price nitrate/salinity on
   the herd side; `resolveWaterCallerInput` has no contamination key and no
   dirty-pivot-line state exists. The audit does not assert contamination is
   absent from the world - only that it is not implemented for crop water.
