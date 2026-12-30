# Gate 4 — Propagating

**Verdict: Partial.** Real coupling exists to NAV, owner hours, cash, field occupancy, liens and replant succession; two intended spread paths (in-season disease spread, shared-equipment/adjacent-block spread) do not exist. Evidence class: **source-verified**; runtime not probed.

## Trace tuple

| Tuple item | Source |
|---|---|
| Public tool / action + schema | all nine perennial tools plus `get_field_status`, `get_observation`, `plant_field`, `sell_structure`, `repair_structure`, `sell_direct`, `donate`, `process_*`, `pay_off_lien`/`release_lien` |
| Registration / availability predicate | registry and phase gates as Gate 1; owner-hour cap on perennial actions; lien gates on sale/removal/donation |
| Handler | `perennialBlockToolEntries`; `structures.ts` `sell_structure` (`structureInUse`); `field-work.ts` `plant_field`; `machinery-repair.ts` `repair_structure` |
| Engine mutation | `establishBlock` writes `state.structures` + ledger; `removeBlock` writes `field.fieldHistory` (with `diseasePressurePct`); `harvestBlock` writes `state.inventory`; `applyBlockWork` writes `extendedSystems.wellbeing.workedHoursToday` |
| Scheduler / Night caller | `structuresWearNight` (`finance/structure-wear-night.ts:15`) decrements every structure by 0.5 condition per 30 days → `applyStructureConditionWrite` (`machinery.ts:527`) restates `resaleValueCents` and stamps `fullResaleValueCents`; `agronomy.ts:1402` stamps frost injury |
| Persisted state | structures bucket, `fieldHistory`, `workHoursToday`, inventory lot, ledger, `programsState.applications` (lien markers) |
| Observation / alert | `perennialBlockAlerts` + `perennialPaybackAlerts` in `buildObservation`; field-level `perennialBlock` view; `get_perennial_status`; NAV breakdown `structures` + `environmentalQuality` |
| Recovery action | remove/replant clears disease only through the successor path; `repair_structure` cannot repair a block structure (F8); prune clears frost |
| Buyer / disposal gate | `sell_perennial_fruit` lien gate; `remove_perennial_block` structure lien gate; `sell_structure` refusal; donation/processing/forced-sale refused-lot disposal |
| Ledger / NAV settlement | `computeNav` (`scoring.ts:1141`), `forcedLiquidationNav` (`:1358`), `structureNavBasisCents` (458), `structureWriteDownCents` (467), `environmentalQualityBreakdown` (589) |
| Evidence | source-verified |

## Propagation paths (verified)

1. **NAV structure (`PERENNIAL-<fieldId>`)**: `establishBlock` appends a structure at condition 100 with `resaleValueCents = perennialBlockValueCents`; `structuresWearNight` decrements 0.5 condition/30 days and writes `fullResaleValueCents` on the first wear; `computeNav` adds `fullResaleValueCents` in `structures` and the negative `resale - full` in `environmentalQuality`, so holding NAV equals the current condition-scaled resale. 12 wears/year → condition 94 after 365 days; 36 wears by day 1095 → condition 82.
2. **Owner-hour cap**: `perennialCapacityGate` reads `state.extendedSystems?.wellbeing.workedHoursToday` and refuses with `OWNER_HOURS_EXCEEDED` when `workedToday + hours > OWNER_OPERATOR_BANDS.maxHoursPerDay` (12; `labour.ts:541`, `perennial-blocks.ts` registry lines 44–67). `chargePerennialHours` adds 4/2/2/3/2 hours for establish/prune/thin/harvest/remove. `labor-system.ts:452` resets `workedHoursToday` to 0 on the wellbeing night pass. If `extendedSystems.wellbeing` is absent, the gate is advisory only (`ownerHourGateDisclosure` reports `enforced: false`).
3. **Cash and labour ledger**: every paid action posts a balanced double-entry (`postLedgerEntry`, `ledger.ts:150`) and recomputes `finance.cashCents`; the shared cash pool means a prune competes with any other enterprise.
4. **Field occupancy**: `plant_field` refuses a field carrying a block with `BLOCK_FIELD_OCCUPIED` + `enablingTool: remove_perennial_block` (`field-work.ts:275-287`); `establishBlock` refuses a field with a stand, fish pond, enterprise or energy site (`FIELD_OCCUPIED`).
5. **Replant succession**: `removeBlock` writes `{ cropId, yearIndex, yieldPerAcre: 0, diseasePressurePct }` into `field.fieldHistory` (slice −4) and sets `lastPerennialRemovalYearIndex`. `establishBlock` calls `orchardReplantSuccessorPressure(field.fieldHistory, cropId)` (`perennial-blocks.ts:818`), which requires `ROTATION_PATHOGEN_HOST_GROUPS[successor] === 'orchard_replant'` (`crop-quality.ts:1743`; `grape` is in the group) and `rotationPathogenPressure(history, cropId)` > 0. The base pressure only becomes > 0 once a prior `orchard_replant` row is in the recent history (`rotationPathogenPressure` uses `ROTATION_INTERVAL_YEARS` and host-group matches), so the successor block inherits `diseasePressurePct = round(base × worstDiseasePct/100 × 1000)/1000` clamped 1..100 and `lastDiseaseYearIndex`.
6. **Fruit lot / lien**: `harvestBlock` mints a lot with `id: FRUIT-<fieldId>-<year>`; `sellPerennialFruitLot` calls `lienSaleGuard(applications, lot.id)` and refuses `SALE_REQUIRES_LIEN_RELEASE`. The same lot id is what a `programsState.applications` collateral marker would name.
7. **Successor annual crop after removal**: for any annual successor whose host group is not `orchard_replant`, the `grape` history row produces no `rotationPathogenPressure` (host-group mismatch), so there is no direct annual-rotation penalty; `plant_field` is allowed once the block is removed and the same-year harvest/removal guards have expired.

## Propagation gaps (verified)

- **No in-season disease spread.** `recordBlockDiseasePressure` has no caller (`rg` across `src` finds only its definition). Disease can only be produced by removing a diseased block and replanting — and since no fresh block is ever diseased, the replant chain has no base case in a fresh run.
- **No adjacency / shared-equipment spread.** Nothing links two block fields.
- **No shared owner-hour coupling when the wellbeing seam is absent** (advisory disclosure only).
- **No repair propagation back to NAV**: a storm- or wear-damaged block structure cannot be restored (`repair_structure` needs a construct order; see F8).

## Gate verdict

- Propagating: **Partial** — NAV, cash, owner hours, field occupancy, lien and replant-history coupling are real; in-season disease and cross-block spread are not.

