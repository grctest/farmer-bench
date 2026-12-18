# Gate 4 — Propagating

**Verdict: PARTIAL (source-verified).** Effects reach the NAV structure, the
shared owner-hour cap, fruit lots, lien holders and successor field use through
real callers. Two expected propagation paths are missing: in-season
disease/stand loss into other blocks or the same block (F1), and in-season
spread via a live disease writer.

## Trace tuple

| Field | Trace |
|---|---|
| Public tool/action and schema | all perennial mutations plus `get_perennial_status`, `get_field_status` (shows `perennialBlock` and `perennialQualityFactor`) |
| Registration/availability predicate | `M/A/E` mutations; `*` reads; `perennialCapacityGate` over `wellbeing.workedHoursToday` with 12 h/day cap |
| Handler | registry wrappers; `chargePerennialHours` increments the same `workedHoursToday` seam the scheduler reads (`src/farmbench/engine/scheduler/capacity.ts#ownerHoursCap`) — establish 4 / prune 2 / thin 2 / harvest 3 / remove 2 |
| Engine mutation | `establishBlock` appends a `structures[]` asset; `harvestBlock` appends a fruit lot; `removeBlock` releases the structure and appends a `fieldHistory` row |
| Scheduler/Night caller | `structuresWearNight` applies condition/resale decay to the block structure on day %30 = 0 via `applyStructureConditionWrite`, stamping `fullResaleValueCents`; `winterInjuryStampedField` writes the frost stamp on Night |
| Persisted state | `field.perennialBlock`, `structures[]`, `inventory[]`, `field.fieldHistory`, `field.lastPerennialRemovalYearIndex`, `extendedSystems.wellbeing.workedHoursToday` |
| Observation/alert | `get_perennial_status` reports `salvageValueCents` (worn structure resale), `realizableValueCents`, `establishmentCostCents`, `paybackBeyondHorizon`; `get_field_status` publishes the factor |
| Recovery action | `prune_perennial_block`, `thin_perennial_fruit`, `remove_perennial_block`, `sell_perennial_fruit` |
| Buyer/disposal gate | `lienSaleGuard` blocks sale of pledged lot and pledged structure; `market-channels` forced-sale checks `lienSaleStatusForLot` |
| Ledger/NAV settlement | `computeNav`/`forcedLiquidationNav`: `structureNavBasisCents` uses `fullResaleValueCents` then subtracts exactly the condition write-down, so NAV structure tracks the outlet resale; inventory bucket sums `lot.valueCents` |
| Exact source symbol | `src/farmbench/engine/scoring.ts#collectRawSums`, `#structureNavBasisCents`, `#structureWriteDownCents`, `#computeNav`, `#forcedLiquidationNav`, `#FORCED_LIQUIDATION_HAIRCUTS`; `src/farmbench/engine/finance/structure-wear-night.ts#structuresWearNight`; `src/farmbench/engine/machinery.ts#applyStructureConditionWrite`; `src/farmbench/engine/perennial-blocks.ts#orchardReplantSuccessorPressure`; `src/farmbench/tools/registry/perennial-blocks.ts#perennialCapacityGate`, `#chargePerennialHours`. |
| Evidence class | source-verified. |

## Coupling paths

1. **NAV structure** — establishment creates `PERENNIAL-<fieldId>` at condition
   100 / resale = establishment cost. Night wear writes condition −0.5 and
   recomputes resale from the stamped `fullResaleValueCents` basis. Scoring adds
   `fullResaleValueCents` and subtracts `structureWriteDownCents` = resale − full,
   so the NAV structure equals the worn resale. Forced-liquidation structures
   bucket is 0.5 (`FORCED_LIQUIDATION_HAIRCUTS.structures`); a `perennial` bucket
   at 0.85 also exists.
2. **Owner hours** — `chargePerennialHours` writes the same `workedHoursToday`
   seam used by scheduler capacity, so a full establish→prune→thin→harvest→remove
   day (13 h) is refused at the cap; actions must span two days. The gate is
   advisory only if the wellbeing seam is absent (not the standard opening).
3. **Other blocks** — each block has its own stamps and structure; the shared
   owner-hour budget is the only cross-block coupling. There is no live
   in-season disease transfer between blocks (F1).
4. **Fruit lots** — harvest mints one `FRUIT-<fieldId>-<year>` lot with the
   provisional tags; sale removes it and posts cash; disposal removes it and
   posts a loss. A refused lot still inflates the inventory NAV bucket (F2).
5. **Lien holders** — `sellPerennialFruitLot` and `removeBlock` call
   `lienSaleGuard`; a pledged lot or structure is refused until a recorded
   release. `disposePerennialFruitLot` has no such guard (F11), so donation and
   processing can remove pledged collateral.
6. **Successor field use** — `removeBlock` appends a `fieldHistory` row carrying
   `diseasePressurePct`; a later `establishBlock` calls
   `orchardReplantSuccessorPressure`, which scales base rotation pressure by the
   worst `orchard_replant` host disease and stamps the new block. A clean
   predecessor leaves no pressure. No in-season succession write exists.

## Paired regressions

- **Positive:** establish a strawberry block, let two day-30 wears run, then
  `get_perennial_status` reports reduced `salvageValueCents`; `computeNav`
  structure bucket equals the reported resale; after removal the field carries a
  `fieldHistory` row and a clean replant starts with no disease stamp.
- **Negative:** a block on a field with a pending plant order or zoned stand can
  still be established (F12 — mutual exclusion gap); a pledged refused lot is
  disposed through donation without a lien check (F11); two blocks in one day
  exhaust the 12 h cap and the second call returns `OWNER_HOURS_EXCEEDED`.
