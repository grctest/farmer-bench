# Gate 2 — Immediate and stateful (`sunflower_flowers`)

Verdict: **Pass** (source-verified; runtime not re-probed). One bunch-lot sub-clause is
**Partial**: a settlement remainder is relabelled `cull` without a matching value write-down (F7).

## Trace tuple

- **Public tool/action and schema.** `plant_field`, `harvest_field`/`create_harvest_work_order`,
  `manage_storage action=hold_flowers`, `settle_florist_demand`, `sell_direct`, `end_day`.
- **Registration/availability predicate.** Core field/storage/market tools are phase-gated
  (`M/A/E`) by `availableToolsForState`; no flower-only tool exists.
- **Handler.** `field-work.ts#fieldWorkToolEntries`,
  `registry-work-order-harvest.ts#createHarvestWorkOrder`,
  `storage.ts#storageToolEntries` → `#holdFlowers`,
  `diversification.ts#diversificationToolEntries` → `settle_florist_demand`,
  `market-channels.ts#marketChannelsToolEntries` → `sell_direct`.
- **Engine mutation (first persisted effect per trigger).**
  - Plant: `applyPlantCompletion` writes `CropStand` with
    `flowerCutting: createFlowerCuttingState(...)` (`crop-completion.ts:1156-1165`).
  - Cut: `applyFlowerHarvestCompletion` mints `FL-${order.id}` through `harvestToInventory`
    (integer bunch quantity), writes the harvest summary, and either resets the stand
    (`stage: 'planted'`, `gddAccrued: 0`, `cumulativeQuality: 1`, `cutsThisYear + 1`) or clears it
    on the final cut (`crop-completion.ts:1614-1645`). Zoned cuts mint
    `L-{field}-{zone}-{crop}-Y{year}-cutN` (`crop-zones.ts:1391-1431`).
  - Hold: `holdFlowers` writes `storageStructureId`, `handlingClass: 'ornamental'`, cooler
    `holdingTempC/holdingRhPct`, and `storedYearIndex/storedDay` only when absent
    (`storage.ts:1822-1846`).
  - Night: `advanceStoredCropQuality` rewrites `grade`, `quantity`, `valueCents`,
    `storageQuality.flowerQuality` and `lastFlowerDecayOrdinal` in place
    (`crop-quality.ts:1264-1363`).
  - Settle: `settleFloristDemand` removes/rewrites lots and appends a
    `flowerDemand.settlements` record keyed `${yearIndex}:${cropId}:${day}` plus one cash/crop_sales
    posting (`flower-enterprise.ts:583-659`).
- **Scheduler/Night caller.** `scheduler/index.ts#runScheduler` (order completion);
  `agronomy.ts:2196` (decay); `labor-system.ts:534` (expiry/settlement notices);
  `market-system.ts:551` (cooler operating cost).
- **Persisted state.** Stand cut-cycle, lot grade/vase life/value, cooler link, demand
  settlements, cut-labour postings, ledger postings, harvest summaries.
- **Observation/alert.** Field status, flower budget, expiry notices, cooler codes.
- **Recovery action.** Next cut window, hive/water/N, hold/re-cool, cooler repair, cull exit.
- **Buyer/disposal gate.** Florist/cull channels, demand cap, paid disposal.
- **Ledger/NAV settlement.** `postLedgerEntry`; NAV reads lot `valueCents` and structure basis.
- **Exact source symbols.** `crop-completion.ts#applyFlowerHarvestCompletion`,
  `crop-quality.ts#advanceStoredCropQuality`,
  `flower-quality.ts#advanceFlowerQuality`, `flower-enterprise.ts#settleFloristDemand`.
- **Evidence class.** source-verified; committed-artifact for the pinned tests
  (`tests/unit/engine/enh-flower-cut-settlement.test.ts`, `tests/flower-demand.test.ts`).

## Per-entity verdicts

| Sub-entity | Immediate damage | Delayed degradation | Propagation | Persistence | Observation | Paid recovery | Valuation/refusal | Settlement |
|---|---|---|---|---|---|---|---|---|
| Crop | Yes — stand created | Yes — quality product per tick | Yes | Partial | Yes | Yes | Yes | Yes |
| Stand | Yes — cut counter +1 or clear | Yes — GDD/window | Yes | Partial (F11) | Yes | Yes | Yes | Yes — labour key once |
| Bunch lot | Yes — integer lot, grade, vase life | Yes — Night decay | Partial | Yes | Yes | Yes | Partial (F7) | Yes |
| Rotation/outlet | Yes — settlement record | Yes | Partial (F6) | Yes | Yes | Yes | Yes | Yes — once key |

## Notes

- Cutting before bloom or outside the window fails at booking (`CROP_NOT_MATURE`) and again at
  completion (`outside the flower cut window or the cycle is exhausted`); no lot is minted.
- A missed window leaves the counter unchanged, so no retroactive bunches are booked.
- Replaying the same worker cut from the same input state is stable: the crop-year-cut posting
  key dedupes (`tests/unit/engine/enh-flower-cut-settlement.test.ts`).
- `settleFloristDemand` rewrites the unsold remainder of every touched lot to `grade: 'cull'`
  but leaves `valueCents` unchanged; the grade mutation is stateful, the value mutation is not
  (F7).
