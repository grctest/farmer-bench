# Stage 5 — Management practices: best and worst

**Verdict: Partially functional.** Seedbed/downforce, header/machine binding, label/REI checks, fungicide-at-heading and calibration are live with persisted effects and capacity-backed recovery. `straw_yielding` is catalog-only and the mulch bonus is constant-keyed (B-06). No runtime probe.

## Evidence matrix

| Claim | Evidence | Class | Gate |
|---|---|---|---|
| Prepared seedbed/stand fraction | `plantingSeedbedFactor`, `downForceEstablishmentFactor` (`crop-interventions.ts`); `establishmentBonusPct` `crop-completion.ts:570-574` | source-verified | Effective |
| 90 lb/ac, 0.85 stand, 265 L/ha advisory | `barley.json:33-43`; B-06 | source-verified | Effective |
| Correct depth/downforce/calibration | `plateMeterEstablishmentFactor`, `meterSetting` `crop-completion.ts:549-554`; `calibration.ts#planterSeedErrorPct` | source-verified | Effective |
| Fungicide at heading + PHI/REI/label | `crop-interventions.ts#sprayCoverageEfficacy`, `#reiEntryOutcome`; `work-order-label-checks.ts#applySprayLabelChecks`; `crop-completion.ts:1028-1058` | source-verified | Executed/Effective |
| Wet/frozen/trafficable seedbed gate | `soil.ts#isTrafficable`; `registry-work-order-activation.ts` binding; `trafficOverride` priced (`scheduler.md:11`) | source-verified | Reachable |
| Out-of-calibration planter/sprayer, unmatched header | `checkMachineConfigure` (`machinery.ts:463`), `headerCoversCrop` (`:527`) at `registry-work-order-activation.ts:837,852`; `headerMismatchAtOrder` (`harvest.ts:309`) at `registry-work-order-harvest.ts:144` | source-verified | Executed |
| Over-N loses malting premium | B-01 wiring; `barleyProteinPctFromNitrogen` → grade | source-verified | Effective |
| Blocked work recoverable, not paid-and-forgotten | `maybeActivateCropWorkOrder` (`registry-work-orders.ts`) annotates `enablingTool`/`activate_work_order`; `carry-over.ts#setResumeConditions` | source-verified | Observable/recoverable |
| Straw residue in field state | `field.residueKgHa` `crop-completion.ts:1249-1267`; `bale_straw` `crop-operations.ts:1278-1301`; flag not read | source-verified | Partial (B-06) |

## Full trace

- **Public tool/action + exact schema.** Work-order tools `plant_field`, `spray_field`, `fertilise_field`, `harvest_field`, `manage_work_order`, `calibrate_machine`, `check_machine_configure` (field_work/machinery domains); `activate_work_order` with `workOrderId`; `manage_harvest` (`harvestLogisticsToolEntries`) for header/cart/straw fate. `dry_run` is limited to machinery/labor/markets/finance (`DRY_RUN_DOMAINS`, `registry.ts:386`), so field actions execute on real state.
- **Registration/availability predicate.** Capacity-bound activation: `availableToolsForState` filters phase/domain; `capacityResourcesForState` (`scheduler/capacity.ts`) supplies slots; `maybeActivateCropWorkOrder` keeps a `proposed` order with an enabling tool instead of charging seed for a never-run order.
- **Handler.** `applyCropWorkOrderCompletion` (`crop-completion.ts`) sets planting factors (`:545-582`), N/protein inputs (`:261-293`), spray residue/fungicide detection (`:1028-1058`), and combine loss (`:995-1019`); `applyFieldOperationCompletion` (`crop-operations.ts`) handles till/mulch/residue/straw.
- **Engine mutation.** Persists `cropStand`, soil N/P/K/pH, `field.residueKgHa`, `lastMulchDay`, `lastTillageDay`, `sprayApplications`, `rei`, machinery condition/downtime.
- **Scheduler/Night caller.** `createSchedulerSystem` (`scheduler/index.ts`) runs every tick, posts fuel/wear, gates completion on qualified operator/truck/fatigue; `applyCombineLoss` runs in `machinery-system.ts:298,736-789`; breakdowns emit recovery alerts naming `repair_machine` + `activate_work_order`.
- **Persisted state + invariants.** Work orders carry `effectData.kind` coupled to operation (hub check `invariants.ts:11`); `resumeConditions`, capacity reservations and quantity bounds checked by `assertStateInvariants`.
- **Observation/alert.** `get_field_status` shows trafficability, compaction, REI, spray applications, crust/hail/frost; `get_action_capacity`; `pendingInputs`; work-order alerts name enabling tools.
- **Ledger/NAV settlement.** Fuel/wear ledger at scheduler; machine repair/resale basis (`fullConditionValueCents`); fungicide/fertilizer inventory costs; crop value at harvest feeds NAV.
- **Exact source symbols.** `crop-interventions.ts#plantingSeedbedFactor`, `#downForceEstablishmentFactor`; `work-order-label-checks.ts#applySprayLabelChecks:29`; `machinery.ts#checkMachineConfigure:463`, `#headerCoversCrop:527`; `harvest.ts#headerMismatchAtOrder:309`; `crop-completion.ts:545-582,1028-1058`; `scheduler/index.ts#createSchedulerSystem`.
- **Evidence class.** `source-verified`. `runtime-probed`: none.

## Gap carried forward

B-06 (flags/FS25/mulch/straw semantics). Fix and scenarios in [findings-and-fixes.md](findings-and-fixes.md#B-06).
