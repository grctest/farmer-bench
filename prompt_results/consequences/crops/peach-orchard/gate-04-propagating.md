# Gate 4 — Propagating

**Verdict: PARTIAL.** Real coupling exists to the NAV structure, the owner-hour pool, inventory and
the successor field history, but disease spread between live blocks does not exist and the lien is
not applied at every outlet.

## Trace tuple

| Field | Detail |
|---|---|
| Public tool/action and schema | Establish/care/harvest/sell/remove tools; donation, processing and forced-sale tools for refused lots. |
| Registration / availability predicate | As gate 1; donation `donate` (community, M/A/E), processing and forced-sale entries as registered. |
| Handler | `perennial-blocks.ts` handlers; donation `community.ts`; processing `value-added-processing.ts`; forced sale `market-channels.ts`. |
| Engine mutation | Structure append/remove, inventory lot create/consume, `fieldHistory` row on removal, `workedHoursToday` charge, ledger postings. |
| Scheduler / Night caller | Structure wear in `structuresWearNight`; owner hours shared with the scheduler's `ownerHoursForState` read of `workedHoursToday`. |
| Persisted state | `structures[]`, `inventory[]`, `FieldState.fieldHistory`, `extendedSystems.wellbeing.workedHoursToday`, `programsState.applications` lien markers. |
| Observation / alert | NAV breakdown `structures` bucket; `perennial:disease:<fieldId>` alert (unreachable); owner-hours readout; lot badges. |
| Recovery action | Remove block, pay off/release lien, prune frost. |
| Buyer / disposal gate | Sale lien guard; donation/processing/forced-sale disposal without lien guard. |
| Ledger / NAV settlement | Structure resale enters the NAV `structures` bucket; lot value enters inventory; salvage posts to `equipment`/`cash`. |
| Exact source symbols | `blockStructureId`, `perennialBlockValueCents`, `orchardReplantSuccessorPressure`, `rotationPathogenPressure`, `ROTATION_PATHOGEN_HOST_GROUPS`, `lienSaleGuard`, `lienSaleStatusForLot`, `consumeInventoryQuantity`. |
| Evidence class | source-verified. |

## Propagation paths

1. **Block → NAV structure.** `establishBlock` appends `PERENNIAL-<fieldId>` to `structures[]`;
   `computeNav` sums `structureNavBasisCents` into the `structures` bucket and books the condition
   write-down through `environmentalQuality`. Monthly wear lowers resale and therefore NAV.
2. **Block → owner-hour pool.** Establish 4 h + prune 2 h + thin 2 h + harvest 3 h + remove 2 h all
   charge `extendedSystems.wellbeing.workedHoursToday`; `perennialCapacityGate` refuses past
   `OWNER_OPERATOR_BANDS.maxHoursPerDay = 12`. The same field is read by
   `scheduler/capacity.ts#ownerHoursForState` and incremented by `labor-system.ts#advanceOwnerWellbeingTick`
   for scheduled owner work, so care competes with field work and other blocks on one budget.
3. **Block → successor field.** `removeBlock` appends a `fieldHistory` row carrying
   `diseasePressurePct`; `establishBlock` reads it through `orchardReplantSuccessorPressure` and
   stamps `diseasePressurePct` on a replanted block. `ROTATION_PATHOGEN_HOST_GROUPS` groups `peach`
   under `orchard_replant`, so peach↔peach and peach↔apple/cherry/grape/strawberry succession share
   the host group.
4. **Block → inventory / lien.** Harvest creates `FRUIT-<fieldId>-<year>`; the lot can carry a lien;
   `sellPerennialFruitLot` checks `lienSaleGuard`, but donation and disposal do not.

## Analysis

- **Disease spread cannot start.** `recordBlockDiseasePressure` has no live caller, so no block ever
  acquires `diseasePressurePct`; the successor path can only inherit zero. The `perennial:disease`
  alert and the health factor are dead code in a live run (**P4**).
- **No in-season spread between standing blocks.** There is no shared-equipment, adjacency or
  pest-pressure path that writes block disease. That is a documented gap, not an invented mechanic.
- **Lien propagation is outlet-inconsistent.** `sell_perennial_fruit` and `remove_perennial_block`
  guard; `donate` and `disposePerennialFruitLot` do not (**P6**).
- **Other blocks:** only the shared owner-hour pool couples blocks; there is no labour crew or
  machine coupling for these synchronous actions.

## Gate-specific findings

- **P4 (High)** disease propagation chain is dead at its source.
- **P6 (Medium)** lien does not propagate to non-cash outlets and disposal.
