# Gate 04 — Propagating

| Trace field | Value |
|---|---|
| Public tool/action and schema | All nine perennial tools (`perennialBlockToolEntries`); coupling read paths `get_field_status`, `get_observation`, `get_nav_breakdown`. |
| Registration / availability predicate | Mutations `M/A/E`; reads `*`. |
| Handler | Perennial handlers plus the shared structure/credit/market handlers that read the same state. |
| Engine mutation | `field.perennialBlock`, `state.structures`, `state.inventory`, `state.ledger`, `state.finance.cashCents`, `extendedSystems.wellbeing.workedHoursToday`, `field.fieldHistory`, `programsState.applications` (lien markers). |
| Scheduler / Night caller | `structuresWearNight` (30-day condition decay of `PERENNIAL-<fieldId>`), `winterInjuryStampedField` (Night frost stamp), `applyStructureWeatherDamage` (storm events on the same structure row). |
| Persisted state | Those seams above; the block's factor and resulting grade/value feed the fruit lot that sits inside inventory NAV. |
| Observation / alert | `perennialBlockAlerts` and `perennialPaybackAlerts` join the observation alert fan-in; the block view is on `get_field_status` and the field decision projection. |
| Recovery action | Cash/hours spent on prune/thin, harvest/sale, disposal, removal. |
| Buyer / disposal gate | Lot-level `lienSaleGuard` on `sellPerennialFruitLot`; `lienSaleStatusForLot`/`lotSettlementGuard` on other outlets; structure-level `lienSaleGuard` on `removeBlock`. |
| Ledger / NAV settlement | Structures bucket (`structureNavBasisCents`) + `structureConditionCents` write-down; inventory bucket less `refusedLotNavHaircutCents`; cash; labour/repair/sales accounts. |
| Source symbols | `structuresWearNight`, `applyStructureConditionWrite`, `structureNavBasisCents`, `structureWriteDownCents`, `refusedLotNavHaircutCents`, `orchardReplantSuccessorPressure`, `perennialCapacityGate`, `chargePerennialHours`, `lienSaleGuard`, `lienSaleStatusForLot` |
| Evidence class | **source-verified** |

## Propagation paths (real callers)

1. **NAV structure**: `establishBlock` appends `PERENNIAL-<fieldId>` (`condition 100`, resale =
   establishment). `structuresWearNight` lowers condition by 0.5 every 30 days through
   `applyStructureConditionWrite`, which stamps `fullResaleValueCents` and rescales
   `resaleValueCents`. `computeNav` prices the structures bucket from `fullResaleValueCents` and
   subtracts the same `structureConditionCents` write-down, so NAV falls exactly with condition.
   `removeBlock` pays `structure.resaleValueCents` to cash and removes the structure, which is
   NAV-neutral (cash up, structures down) and records `removalHaircutCents`.
2. **Owner hours**: `perennialCapacityGate` reads `extendedSystems.wellbeing.workedHoursToday`
   against `OWNER_OPERATOR_BANDS.maxHoursPerDay` (12, from `catalog/data/labour/labour.json`).
   `chargePerennialHours` adds 4/2/2/3/2 hours after success. The same counter is charged by other
   owner-hour tools and reset at Night (`advanceOwnerWellbeingTick`, line 452), so an orchard's
   care consumes the day's shared budget and a full day blocks further work.
3. **Cash**: `establishBlock`/`applyBlockWork`/`sellPerennialFruitLot`/`disposePerennialFruitLot`/
   `removeBlock` all post through `postLedgerEntry` and recompute `finance.cashCents` from the cash
   balance, so the block's capital, care, sale and salvage share the farm's single cash pool.
4. **Inventory / NAV**: `harvestBlock` appends `FRUIT-<fieldId>-<year>` to `inventory`;
   `computeNav` counts it at `valueCents` and subtracts `refusedLotNavHaircutCents` when a hold,
   quarantine or unsound grade exists. `'sample'` is **not** in `UNSOUND_LOT_GRADES`, so a refused
   apple lot stays at full book value (C10).
5. **Liens**: a pledged lot is refused by `sellPerennialFruitLot` (`SALE_REQUIRES_LIEN_RELEASE`),
   and a pledged `PERENNIAL-<fieldId>` structure is refused by `removeBlock` with
   `enablingTool: 'pay_off_lien'`. **Gap (C16)**: the refused-lot disposal inside `donate` and
   `process_value_added_batch` runs before `lotSettlementGuard`/`lienSaleStatusForLot`, so a
   pledged `sample` lot can be destroyed without a lien release (the forced-sale channel does
   check the lien before disposal).
6. **Field history / successor**: `removeBlock` appends `{cropId:'apple', yieldPerAcre:0,
   diseasePressurePct: removedDiseasePct}` to `field.fieldHistory`. A successor
   `establish_perennial_block` calls `orchardReplantSuccessorPressure`, which scales
   `rotationPathogenPressure` (host group `orchard_replant`) by the worst recorded
   `diseasePressurePct`. Because `recordBlockDiseasePressure` has no live caller, a real block's
   `removedDiseasePct` is always 0, so in-season disease does not propagate (C7).
7. **Other blocks / crops**: only through shared cash and owner hours; the block occupies the
   field, blocks annual planting (`FIELD_OCCUPIED`) and prevents a second block.

## Gate verdict

**Partially functional.** NAV structure wear, shared owner hours, shared cash, lot-level liens and
field history all propagate through real callers. Two propagation paths are inert: in-season
disease never enters the successor pressure (C7), and the lien guard is skipped on the
donation/processing disposal path (C16). The refused-lot NAV haircut does not recognise `sample`
(C10).
