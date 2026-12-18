# Stage 9 — Harvest execution and quality grading

**Verdict: fully functional.** Gates E/R/X/F/O/S/P pass. Evidence class:
**source-verified**.

## Public tool / action and schema

- `harvest_field` / zoned harvest (`field-work.ts`, order 18–19),
  `configure_machine` (`machinery-configure.ts`), `manage_harvest`
  (`harvest-logistics.ts`). Harvest schema admits concave/fan/speed/rotor/sieve,
  `headerId`, `rockTrapEngaged`, `zoneId`/`zones[]`; validated by
  `registry-work-order-harvest.ts#parseHarvestSettingFields` and
  `COMBINE_SETTING_WINDOWS`.

## Evidence matrix

| Claim | Symbol / file | Evidence class |
|---|---|---|
| Header covers canola on a configured combine | `equipment.json` combine `crop_scope` includes canola; `machinery.ts#headerCoversCrop`, `#checkMachineConfigure`; `machine-capability.ts` and `registry-work-order-activation.ts#activateOperationWorkOrder` enforce it | source-verified |
| Combine settings inside `COMBINE_SETTING_WINDOWS` priced | `machinery.ts#COMBINE_SETTING_WINDOWS` (1703), `#crackedGrainDockPct` (1753); `harvest.ts#combineLossFromSettings` (rotor/cracked/dockage); both wired at `crop-completion-harvest.ts` lines 1047–1071 | source-verified |
| Cracked grain / dockage / mismatch / rock outcomes wired | `harvest.ts#headerMismatchOutcome` (18% + 5% dockage), `#rockIngestionOutcome`, `harvestToInventory` (mints lot, applies mismatch loss); `machinery-system.ts#applyCombineLoss` single-writer stamp `hasCombineLossApplied` prevents double charge | source-verified |
| Integer bushels, 50 lb/bu, 13% severe gate, grade/dockage persisted | `harvest.ts#harvestToInventory` (safe-integer quantity, moisture/test-weight asserts); `grain-handling.json#canola` 50 lb/bu / 13% severe; `crop-completion-harvest.ts` grade worst-of (1446–1459) | source-verified |
| Nutrient export reconciled, bounded by soil pool | `crop-nutrients.ts#settleCropNutrientsAtHarvest` (net export capped by pool); `crop-completion-harvest.ts#settleCropNutrientsAtHarvest` call (830–836) | source-verified |
| Rejected work rolls back, no lot minted | `harvest.ts#harvestToInventory` throws `UNSELLABLE_CROP`/`RangeError` before minting; work-order handler returns rejection with state unchanged; idempotency key `L-<order.id>` | source-verified |
| 60 bu/ac ceiling bounds lot; oilseed (not grain) grading | `crop-completion.ts` `catalogMaxYield = crop.yield_ceiling.quantity (60)`; `grain-handling.json#canola.handling_class = 'oilseed'`; `oilseedLbPerBushel('canola') = 50` conversion used for dockage and insurance bushels | source-verified |

## Complete trace

- **Registration/availability:** harvest tools phase M/A/E, bind a combine whose
  `crop_scope` covers canola; mismatch must be explicitly acknowledged.
- **Handler → engine mutation:** `crop-completion-harvest.ts#applyHarvestCompletion`
  computes quality overlay, combine loss, pollination/bee hazard, shatter,
  grade, moisture, test weight, then calls `harvestToInventory` and posts ledger.
- **Scheduler/Night:** scheduler completes the order; Night `applyCombineLoss`
  stamp and storage shrink run once.
- **Persisted state/invariants:** `InventoryLot` (grade, moisture, testWeight,
  quantity, programme identity, wetHoldingHours), harvest summary keyed
  `fieldId:cropId:yearIndex` (`harvest-summary.ts#assertHarvestSummaryState`),
  state invariants bound all lots.
- **Observation/alert:** harvest readiness, header mismatch reason, rock damage,
  frost override, `explain` block mirroring settlement helpers.
- **Ledger/NAV:** lot book value, harvest cost, repairs posted once by order id;
  lot replaces growing-crop NAV.
- **Repeatability:** single mint choke point; replay of a completion is a no-op.

No open finding unique to this stage.
