# Gate 2 - Immediate and stateful

Verdict: **Partially functional.** Agronomic triggers write persisted stand/lot/ledger state; the bin/dryer triggers have no persisted storage mutation because the lot is refused.

Audit identity: seed 1, standard ruleset, 365-day horizon, full observability,
herd livestock detail, baseline perturbation, standard difficulty, pragmatist
stance. No runtime probe was run.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `plant_field`, `harvest_field`, `spray_field`, `manage_storage`, `sell_spot` |
| Registration and availability predicate | standard crop tools |
| Handler | `crop-completion.ts#applyPlantCompletion`; `crop-completion-harvest.ts#applyHarvestCompletion`; `storage.ts#dryBatch`, `#storeGrain` |
| Engine mutation | stand; lot `lb` (moisture, grade, splits, FM, value); `wetHoldingHours`; ledger |
| Scheduler/Night caller | scheduler; Night (skips the lot) |
| Persisted state | `fields[].cropStand`, `inventory[]`, `ledger.postings`, `fieldHistory` |
| Observation/alert | shatter, head rot, crust, wet-limit |
| Recovery action | replant, spray, aeration, dispose |
| Buyer/disposal gate | `settledLotPriceCents` |
| Ledger/NAV settlement | `postLedgerEntry`; `computeNav` |
| Source symbols | `harvest.ts#harvestToInventory`; `crop-completion-harvest.ts` |
| Evidence class | source-verified |

## First persisted mutation

| Trigger | First mutation |
|---|---|
| Plant | `CropStand` created; planting fitness; no history row |
| Frost | failed stand (`deathCause: frost`) or quality loss |
| Sclerotinia | `stand.infectionPressure`; harvest `diseasePressure` and grade |
| Missed harvest | `dryBeanShatterLbTotal` subtracted from harvested pounds; alert |
| Wet harvest | lot `moisturePct`, `wetHoldingHours`/limit; `sample` grade above 22% at the shared pricing layer |
| Bin/dryer attempt | **No mutation** - the handler returns `NON_GRAIN_STORAGE_PROFILE` / `NON_GRAIN_LOT` with the unchanged state |
| Sale | lot decrement and balanced posting; dry-bean dock per pound |

The storage refusals are explicit domain rejections (not harness faults), so the agent sees the refusal, but there is no alternative storage path for the lot.
