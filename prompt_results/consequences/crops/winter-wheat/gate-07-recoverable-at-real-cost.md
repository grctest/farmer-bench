# Gate 7 — Recoverable at real cost

**Verdict: Partial.** Drying, aeration, bin prep, pest baiting and failed-stand termination are real, priced, once-only recoveries. The Feekes spray is bookable but cannot earn its promised protection, autumn replant of winter wheat is refused, and a mature whole-field stand past its window has no recovery at all.

## Trace tuple

| Item | Evidence |
|---|---|
| Public tool/action and schema | `spray_field`, `manage_storage` (`dry_batch`, `aerate`, `prep_bin`, `bait`, `move`, `enter_bin`), `terminate_crop`, `plant_field replant:true`, `harvest_field`. |
| Registration and availability predicate | Phase `M/A/E` (harvest `*`); storage actions registered in `storage.ts:2348-2406`; terminate at `field-work.ts:576`. |
| Handler | `createSprayWorkOrder`, storage action handlers, `createTerminateWorkOrder`, `createPlantingWorkOrder`, `createHarvestWorkOrder`. |
| Engine mutation | Spray effect + `growthStageAtApplication`; `dryGrainLot` resets loss share and moisture copy (`drying.ts:788-859`); `baitStoragePests` zeroes pests (`storage-logistics.ts:513`); `terminate_crop` clears the stand (`crop-completion.ts:1778-1789`); replant calls `replantZone` (`crop-zone-commit.ts:868-873`). |
| Scheduler/Night caller | Spray/harvest/terminate completion through the scheduler; drying batches record once-keys in the Night dryer controller. |
| Persisted state | Work-order effect data, lot moisture/grade/storageQuality, zone stand, batch queue ids, ledger postings. |
| Observation/alert | WET_HOLDING_LIMIT/SILO_HEATING name `manage_storage`; failed stand visible in field status. |
| Recovery action | As above. |
| Buyer/disposal gate | Dried grain can clear the elevator severe-moisture gate (`assertLotSaleable`); refused lots dispose at `2,500 ¢` (`refusedSaleDisposal`). |
| Ledger/NAV settlement | Drying fuel/fee and batch costs post once (`dryerBatchOnceKey`); bait costs `4,000 ¢`; terminate books field work; replant books seed and work again. |
| Exact source symbols | `dryGrainLot`, `recordFinishedDryingBatch`, `dryerBatchOnceKey`, `baitStoragePests`, `storagePestBuyerGate`, `createTerminateWorkOrder`, `terminationAllowedForStand`, `replantZone`, `canReplantZone`, `fungicideSprayedAtHead`. |
| Evidence class | source-verified. |

## Recovery-by-omission

| Omission | Recovery reachable? | Bounded / once-only? | Residual damage |
|---|---|---|---|
| Wet grain in bin | Yes: `dry_batch` (capped `5,000 bu` per window, `maxDryerBushelsPerCall`), `aerate`, `move` isolation. | Yes: batches keyed by `dryerBatchOnceKey`; fuel and fee post once. | Heat damage share above the air ceiling; grade already lost stays lost (drying only regrades `high moisture`). |
| Storage pests | Yes: `bait` at `4,000 ¢`. | Yes: zeroes the population and clears lot flags. | Prior shrink and grade loss are not refunded. |
| Failed autumn stand (winterkill, frost, hail) | Whole-field: yes, terminate then replant. Zoned: only through `plant_field replant:true`, which calls `replantZone`; **in autumn this throws `NO_REPLANT_WINDOW`** because `canReplantZone` uses the mid-Oct frost day 290 and a 1,650 GDD target (`crop-zones.ts:961-979, 1043-1082`). | The refusal is not a coded tool result: it is a `TypeError` thrown inside `applyZoneDECommit` (`crop-zone-commit.ts:996-1002`) with no catch in the scheduler completion loop (`scheduler/index.ts:2657-2669`). | The field cannot be re-planted in autumn even though winter wheat overwinters. |
| Missed Feekes spray | Tool is bookable, but `fungicideSprayedAtHead` requires the spray's absolute ordinal within ±7 days of `plantingYear*365 + predictedFloweringDay` (`crop-completion.ts:1297-1321`). `predictedFloweringDay` is `plantingDay + round(1650×0.6/12) ≈ plantingDay + 83` (`phenology.ts:22-50`), which lies in the planting year, while real flowering occurs after vernalization in year 1. No spray that is tagged at the real flowering stage can satisfy both. | No. | The unsprayed branch always applies: `0.88`/US No. 3 at pressure ≥ 0.25 and `0.55–0.7`/sample at ≥ 0.5 (`crop-quality.ts:2006-2031`). |
| Mature stand past Jul 20, whole-field | **None.** Harvest returns `OUTSIDE_HARVEST_WINDOW` forever (`registry-work-order-harvest.ts:340-364`); terminate returns `NOT_A_COVER` because the stand is neither failed nor a cover (`registry-work-orders.ts:2631-2640`, `terminationAllowedForStand` 221-228). | n/a | The field stays occupied for the rest of the run, with no alert and no disposal. |
| Mature stand past window, zoned | Yes: the zoned path has no calendar gate and will harvest late with delay/shatter loss (`crop-zone-commit.ts:1006-1119`). | One lot per zone per year id (`Y{yearIndex}`). | Yield floors at zero; the field frees. |

## Verdict

Paid recovery is real for storage and for failed stands on the whole-field path. It is broken or absent for the two wheat-specific cases that matter most: the timed head spray and the out-of-window mature stand.
