# Gate 7 — Recoverable at real cost

**Gate verdict: Partial.** Replant and terminate-and-rotate are reachable and paid; re-cut and bale re-conditioning are not, and recovery never restores the lost stand age or the zoned stand itself.

## Trace tuple

| Element | Trace |
|---|---|
| Public tool/action and schema | `plant_field` with `replant: true`; `terminate_work_order`/`terminate_cover`; `manage_forage action: test|budget`; `manage_storage` (grain aeration/drying); `sell_forage`; `manage_livestock` feed |
| Registration/availability predicate | phase-gated M/A/E; replant requires `field.cropStand.stage === 'failed'` or `replantRecommended` (`registry-work-order-planting.ts:845-885`) |
| Handler | `createPlantingWorkOrder`; `createTerminateWorkOrder`; `forageToolEntries` |
| Engine mutation | Replant replaces the stand with a fresh `createCropStand` (`plantingYear` = now); termination removes `cropStand` and banks N through `applyCoverTermination` (`crop-operations.ts:1446-1574`); forage test adds a bounded lab record |
| Scheduler/Night caller | Seed expense on dispatch (`runScheduler`); termination and mowing fuel/wear; Night resolves tests |
| Persisted state | New `cropStand`, `fieldHistory` row, `forage.tests`, soil N after termination |
| Observation/alert | `REPLANT_REQUIRED` result with `replantEconomics` (whole-field only); termination `NOT_A_COVER` guard; test turnaround in `manage_forage status` |
| Recovery action | Re-seed, terminate-and-rotate, sell/dry hay, lab test |
| Buyer/disposal gate | see gate 8 |
| Ledger/NAV settlement | Seed purchase debit; fuel/wear; no restoration of perennial NAV beyond the fresh stand's establishment basis |
| Exact source symbols | `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder`; `src/farmbench/engine/crop-operations.ts#applyCoverTermination`; `src/farmbench/tools/registry-work-orders.ts#COVER_TERMINATION_CROP_IDS`, `#terminationAllowedForStand`; `src/farmbench/engine/forage.ts#testForageLot` |
| Evidence class | source-verified |

## Recovery options compared

| Option | Reachable | Cost | Once-only | Residual damage |
|---|---|---|---|---|
| Re-seed (replant) | Yes after a **failed** stand (frost/drown/hail/drought/heat). For **alfalfa** no `REPLANT_TRIGGERS` entry exists, so crusting never sets `replantRecommended` (`timing-curves.ts:484-542`). | Seed 9,100¢/ac at 17.5 lb/ac × 520¢/lb, plus fuel/operator | Yes, a new stand replaces the failed one | Stand age restarts at year 1; prior history stays; no insurance of the lost stand |
| Re-cut | Whole-field: yes, the stand resets and can be cut again after 1,000 GDD. Zoned: **no** — the stand is removed at cut 1. | Fuel/wear per cut | Per cut | Zoned stand unrecoverable |
| Re-condition bales | **No dedicated hay re-conditioning tool.** Aeration/drying (`withAerationMetadata`, `dryGrainLot`) is the grain-lot path; hay lots carry `nightlySpoilageOwned` and simply spoil. | n/a | n/a | Combustion risk persists |
| Divert to feed | Hay is a ration product; feeding consumes the lot at nominal feed value | Feed value | Yes | Wet/heat-damaged lot is not restored |
| Terminate and rotate | Yes; `COVER_TERMINATION_CROP_IDS` includes alfalfa so termination banks residue N | Machine/fuel | Yes per field-year | Perennial stand and its NAV are removed |
| Lab test | Yes, 4,500¢ and a seeded turnaround | 4,500¢ | Capped 24 pending | RFV revalues but cannot lower moisture or combustion risk |

## Notes

- Termination of a healthy alfalfa stand is deliberately allowed (it is on the cover-eligible list), so the agent can always exit the perennial at a real machine cost rather than being trapped.
- No recovery path restores `standAgeFactor`; the only "reset" is replanting, which loses all accumulated stand value and age.
- Because the default zoned stand vanishes at cut 1, there is nothing left to recover after harvest; the loss is silent.
