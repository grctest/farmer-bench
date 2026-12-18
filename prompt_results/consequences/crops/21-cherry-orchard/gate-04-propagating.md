# Gate 4 — Propagating

**Verdict: Partially functional.** The block's condition reaches the NAV structure, the shared
owner-hour cap, the fruit lot, the ledger, liens and successor field history through real callers.
Disease spread between blocks is inert (no writer), and there is no in-season block-to-block
contagion path.

| Trace field | Current source |
|---|---|
| Public tool / action | All perennial mutations; `sell_product`/market-channel and community donation/processing/forced-sale outlets; `pay_off_lien`/`release_lien`; `plant_field` for successor use. |
| Handler | `perennialBlockToolEntries` handlers; `community.ts#communityToolEntries`; `market-channels.ts#marketChannelsToolEntries`; `value-added-processing.ts#valueAddedToolEntries`. |
| Engine mutation | `establishBlock`, `harvestBlock`, `sellPerennialFruitLot`, `disposePerennialFruitLot`, `removeBlock`, `orchardReplantSuccessorPressure`. |
| Scheduler / Night caller | `structuresWearNight` decays the NAV structure every 30th day; `agronomy.ts` Night loop stamps block injury. |
| Persisted state | `structures[].condition` / `.resaleValueCents`, `inventory[]`, `ledger[]`, `programsState.applications[]` lien markers, `FieldState.fieldHistory`, `wellbeing.workedHoursToday`. |
| Observation | `get_perennial_status.salvageValueCents`, `perennialBlockView`, `lienSaleStatusForLot` badges, `get_field_status.perennialQualityFactor`. |
| Recovery | `repair_structure` for worn structure condition; paid prune/thin; `pay_off_lien` to release collateral. |
| Buyer / disposal gate | `lienSaleGuard` (sale, removal), `lienSaleStatusForLot` (forced-sale disposal), `FRUIT_REFUSED_GRADES`. |
| Ledger / NAV | Establish: cash↔equipment; care: cash↔labor; sale: cash↔crop_sales; disposal: cash↔losses; removal: cash↔equipment. `computeNav` / `forcedLiquidationNav` include structures and inventory. |
| Evidence class | **source-verified**; no runtime probe. |

### Real coupling paths

1. **NAV structure** — `establishBlock` appends `{id:'PERENNIAL-<fieldId>', condition:100, resaleValueCents: perennialBlockValueCents(...)}` (lines 480–494). `structuresWearNight` (`finance/structure-wear-night.ts` lines 21–31) decrements condition 0.5 every 30 days via `machinery.ts#applyStructureConditionWrite`, which recomputes resale. `get_perennial_status` reports the current `salvageValueCents` (registry lines 639–641). `removeBlock` settles at the worn value (lines 1372, 1390).
2. **Shared owner-hour cap** — `PERENNIAL_OWNER_HOURS = {establish:4, prune:2, thin:2, harvest:3, remove:2}` (`tools/registry/perennial-blocks.ts` lines 31–33). `perennialCapacityGate` refuses when `workedHoursToday + hours > OWNER_OPERATOR_BANDS.maxHoursPerDay`; `chargePerennialHours` adds the hours on success. If the `wellbeing` seam is absent, `ownerHourGateDisclosure` reports `enforced:false` and no cap is applied.
3. **Fruit lot and liens** — `harvestBlock` mints `FRUIT-<fieldId>-<year>`; `sellPerennialFruitLot` calls `lienSaleGuard(state.programsState?.applications ?? [], lot.id)` (lines 1182–1185), refusing `SALE_REQUIRES_LIEN_RELEASE` with `pay_off_lien`/`release_lien`. `removeBlock` applies the same guard to `PERENNIAL-<fieldId>` (lines 1353–1368).
4. **Successor field use** — `removeBlock` appends a bounded `fieldHistory` row carrying `diseasePressurePct` (lines 1402–1410); a later `establishBlock` calls `orchardReplantSuccessorPressure` (lines 442–445) so a diseased predecessor raises the successor's `diseasePressurePct`. `ROTATION_PATHOGEN_HOST_GROUPS.cherry = 'orchard_replant'` (`crop-quality.ts#...`, line 1674).
5. **Forced-sale disposal** — `market-channels.ts` checks `lienSaleStatusForLot(...).saleBlocked` before `disposeRefusedLotForForcedSale` (lines 715–722, 766–773), so pledged refused fruit cannot be destroyed out from under the lender.

### Remaining spread gaps

- `recordBlockDiseasePressure` (perennial-blocks.ts 790–812) has **no caller**, so no block or
  history row ever receives nonzero disease from a live path; the successor pressure and disease
  alert never fire. `orchardReplantSuccessorPressure` is read only at establishment. **source-verified**.
- Donation (`community.ts#disposeRefusedLotForDonation`, line 1442) and processing
  (`value-added-processing.ts#disposeRefusedLotForProcessing`, line 121) call
  `disposePerennialFruitLot` without `lienSaleStatusForLot`, so a pledged refused lot can be
  consumed at those two outlets without a release. The forced-sale half of the prior finding is
  resolved; these two are not. **source-verified**.
- No in-season spread from one block to another: there is no shared equipment/crew disease seam
  for perennial blocks; the only cross-block path is replant succession.

### Positive / negative regression pair

- **Positive:** a worn structure at condition 90 has `resaleValueCents` written down and `removeBlock` returns `salvageBasis:'structure-resale'` with `removalHaircutCents = navBasisCents − salvageValueCents` and no double NAV; a pledged lot presented at `sell_perennial_fruit` or a forced sale returns `SALE_REQUIRES_LIEN_RELEASE`.
- **Negative:** a clean block removal writes `diseasePressurePct: 0` to history and a replant gets no successor pressure; an unpledged refused lot disposes once for 2,500¢ at each outlet with no lien refusal.
