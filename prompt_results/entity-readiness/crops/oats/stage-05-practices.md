# Stage 5 — Management practices: best and worst (oats)

**Stage result: fully functional.**
Persona: seed `1`, `realism_v1`, `standard`, 365 d. Source-verified; runtime not re-probed.

## Complete trace

| Gate | Current reality | Exact source symbol | Evidence class |
|---|---|---|---|
| Exposed | Field-work tools (`plant_field`, `spray_field`, `harvest_field`, `fertilise_field`, `irrigate_field`) plus work-order lifecycle verbs are registered once; `scout_field` and label/REI/PHI reads precede spraying. | `tools/registry/field-work.ts#fieldWorkToolEntries`, `tools/registry/scheduler.ts#schedulerToolEntries`; `application-constraints.ts` | source-verified |
| Reachable | Orders bind a qualified machine/operator or queue with `activate_work_order`; untrafficable/frozen ground pauses with a reason; seed shortage leaves order queued with `order_input` hint. | `scheduler/index.ts#runScheduler`; `tools/registry-work-orders.ts#maybeActivateCropWorkOrder`; `scheduler/capacity.ts` | source-verified |
| Executed | Seedbed/downforce/population, spray coverage/drift/REI and harvest settings all mutate persisted stand/soil state via completion handlers; replay idempotent by order id. | `crop-interventions.ts#plantingSeedbedFactor/#downForceEstablishmentFactor/#sprayCoverageEfficacy/#reiEntryOutcome`; `crop-operations.ts#applyFieldOperationCompletion`; `crop-completion.ts#applyPlantCompletion` | source-verified |
| Effective | Best practice: prepared early-spring seedbed, 2.5 bu/ac at 32 lb/bu, 0.85 final stand reaching yield, correct depth/downforce (40–150 psi band), 340 L/ha operation volume; scouting before spraying; label/PHI/REI enforced. | `crop-interventions.ts#SEEDEBED_ESTABLISHMENT_BONUS_PCT=0.08`; `crop-completion.ts` ~1025–1064; `oats.json#fs25_reference_seed_rate`; `work-order-label-checks.ts#BLOCKING_LABEL_REASONS` | source-verified |
| Effective | Worst practice priced/refused: wet/frozen seedbed, forced untrafficable work (`trafficOverride` adds mud wear/fuel), miscalibrated planter (population error folded into stand) and sprayer, unmatched header (18% loss + 5% dockage), fast combine (cracked/rotor loss). | `soil.ts#isTrafficable`; `scheduler/work-orders.ts#trafficOverride`; `crop-operations.ts#machinePhysicsForOrder`; `machinery.ts#plantingPopulationError`; `harvest.ts#HEADER_MISMATCH_LOSS_PCT`, `#combineLossFromSettings` | source-verified |
| Effective | Mulch/no-till residue credit reaches state; a `till` order on a no-till field is refused. | `timing-curves.ts#MULCH_BONUS_CROPS` (oats), `crop-completion.ts` 999; `tillage-policy.ts#TILLAGE_FORBIDDEN_OPERATIONS`, `#tillageConflictReason` | source-verified |
| Effective | Nurse-crop companion changes persisted state: `plant_intercrop` with `oats_nurse` writes a standing-forage record with competition 0.9 and 20 kg/ha N credit on termination; not a catalog label. | `intercropping.ts#INTERCROP_PROFILES.oats_nurse`, `#plantIntercrop`, `#terminateIntercrop`; `tools/registry/intercropping.ts` | source-verified |
| Observable / recoverable | Blocked work stays recoverable: `paused_operator` / `paused_operator:machine breakdown` alerts name `repair_machine` + `activate_work_order`; spray blocks name `scout_field`. | `observe.ts#buildObservation`; `observe-alerts.ts#noticeEnablingTool`; `field-work-resistance.ts` | source-verified |
| Settled | Each intervention posts fuel/wear/labour once per order key; cash and inventory reconciled through the ledger. | `scheduler/index.ts#postWorkOrderCosts`; `ledger.ts#postLedgerEntry` | source-verified |

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| 2.5 bu/ac × 32 lb/bu and 0.85 stand affect realised yield | source-verified | `seed-populations.ts`, `crop-completion.ts` ~1025 |
| 340 L/ha operation volume from catalog | source-verified | `oats.json#fs25_reference_seed_rate` |
| scout-before-spray / label gates | source-verified | `work-order-label-checks.ts`, `application-constraints.ts` |
| header mismatch / combine settings priced | source-verified | `harvest.ts#combineLossFromSettings`, `#HEADER_MISMATCH_LOSS_PCT` |
| no-till refuses till | source-verified | `tillage-policy.ts#TILLAGE_FORBIDDEN_OPERATIONS` |
| nurse crop persists state | source-verified | `intercropping.ts#plantIntercrop` |

## Notes

No oat-specific practice defect found. `implementFoulingPct` is advisory-only by design
(published in `machinery-logistics.ts`, no wear/fuel settlement consumer) and is out of
scope for oats.
