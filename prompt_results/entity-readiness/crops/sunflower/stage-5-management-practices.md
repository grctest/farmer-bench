# Stage 5 — Management practices: best and worst (`sunflower`)

**Stage verdict: Partially functional.** Seedbed/downforce/spray/label gates,
no-till refusal and combine settings are live and persist state; the hired
hive is a real capacity/yield input but its significance is not advertised to
the agent.

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Gate | Result |
|---|---|---|---|---|
| Warm prepared seedbed + 22,000 seeds/ac + 0.9 stand | `catalog/data/crops/sunflower.json:33-43`; `crop-interventions.ts:46` `plantingSeedbedFactor`; `crop-completion.ts:566-660` | source-verified | Effective | pass |
| Downforce / planter calibration | `crop-interventions.ts:86` `downForceEstablishmentFactor`; `crop-completion.ts:304-319` `plateMeterEstablishmentFactor` | source-verified | Effective | pass |
| 143 L/ha planting operation | `sunflower.json:40-43` `fs25_reference_seed_rate` | source-verified | Exposed | pass |
| Spray coverage / drift / REI / label | `crop-interventions.ts:188` `sprayCoverageEfficacy`, `:324` `reiEntryOutcome`, `#applySprayDriftComplaints`; `tools/work-order-label-checks.ts#applySprayLabelChecks`, `#BLOCKING_LABEL_REASONS` | source-verified | Effective | pass |
| PHI / residue compliance at harvest | `crop-completion.ts:1168` `phiViolated` → grade `sample`; `harvest.ts#harvestGrade` | source-verified | Effective | pass |
| No-till refuses `till` | `engine/crop-operations.ts#applyFieldOperationCompletion` (`lat.md/crops.md:47`) | source-verified | Reachable | pass |
| Residue plan compatible with stubble flag | `timing-curves.ts:825` mulch bonus; `crop-completion.ts:334-353` `residueKgHaForHarvest` for lb unit; `sunflower.json:74` stubble flag | source-verified | Effective | pass |
| Header scope + combine setting windows | `equipment.json:710`; `machinery.ts:527` `headerCoversCrop`, `:1033` `COMBINE_SETTING_WINDOWS`, `:1054` `combineRotorLossPct`, `:1083` `crackedGrainDockPct`; `harvest.ts:189` `combineLossFromSettings`, `:242` `combineSettingsInBounds`; `machinery-system.ts:785-789` | source-verified | Executed | pass |
| Hired hive is a capacity input that boosts yield | `bees.ts:457-473` sunflower sensitivity 0.7 at 0.5 hives/ac; `agronomy.ts:656-661,722-733` flowering gate; `crop-completion.ts:1124-1147` harvest gate; `apiaryContracts` service path (`remediation-state.md:39` booking-fee settlement) | source-verified | Effective | pass |
| Hive-density option shown to agent | not published by `get_field_status`/`get_crop_guide`/`buildObservation` | source-verified | Observable | **partial — SF-07** |
| Blocked work recoverable, not paid-and-forgotten | `tools/registry.ts#maybeActivateCropWorkOrder` annotates `workOrderId`/`enablingTool: activate_work_order`; `observe.ts#buildObservation` surfaces paused orders naming `repair_machine` + `activate_work_order` (`lat.md/tools.md:24`) | source-verified | Recoverable | pass |
| Calibration failure fail-safe | `registry-work-order-activation.ts:732-746` `harvestImplementCoversCrop`; `harvest.ts:309-323` `headerMismatchAtOrder` refuses incompatible header at order creation (`RESOURCE_INCOMPATIBLE` → `configure_machine`) | source-verified | Reachable | pass |

## Full trace

- **Public tool/action + exact schema.** `plant_field` (required
  `field_id|fieldId`, `crop|cropId|crop_id`, `seed_units|seedUnits`;
  `registry.ts:262-266`), `spray_field` (`:267-271`), `fertilise_field`
  (`:272-276`), `harvest_field` (`:277`), `configure_machine` /
  `check_machine_configure` (`machinery.ts:463`), `manage_bees action:place`
  and pollination contracts (`tools/livestock/apiary.ts`,
  `registry-apiary-contracts.ts`), `activate_work_order`,
  `repair_machine`, `set_tillage_system`.
- **Registration / availability.** `TOOL_REGISTRY` `registry.ts:380-429`;
  uniqueness guard `:432-441`; phase availability `:452-468`; state
  availability `:498-517`; `providerVisibleTools` `:520-522`. The apiary
  tools are gated by domain presence; a hired pollination contract reaches
  sunflower through `activePollinationContractColonyIds`, not through a
  crop-specific tool prerequisite.
- **validateToolArgs / normalizeToolArgKeys.** `dispatcher.ts:1169`
  `validateToolArgs`; `:1387` `normalizeToolArgKeys`; closed required-alternative
  schemas for plant/spray/fertilize/harvest at `registry.ts:351-375`;
  `TOOL_ARG_ALIASES` in `registry-types.ts`.
- **invokeTool → handler.** `dispatcher.ts:798/881`; work-order tools in
  `tools/registry-work-orders.ts` and variants
  (`registry-work-order-planting.ts`, `registry-work-order-harvest.ts`,
  `registry-work-order-lime.ts`, `registry-work-order-activation.ts`);
  label checks in `tools/work-order-label-checks.ts`.
- **Engine mutation.** Completion calls `crop-completion.ts#applyCropWorkOrderCompletion`
  (`:1396+`) → seedbed/downforce factors, soil nutrients, stand creation,
  harvest lot; spray efficacy/drift/REI via `crop-interventions.ts`; no-till
  refusal via `crop-operations.ts`; combine loss via `harvest.ts:189/242` and
  `machinery.ts:1054/1083`.
- **Scheduler / Night caller.** `scheduler/index.ts#runScheduler` binds
  qualified machine/operator, posts fuel/wear, gates completion
  (`lat.md/scheduler.md:35`); machinery night pass at `machinery-system.ts:785`
  applies setting-based loss/dockage; `tick.ts#runTick` order.
- **Persisted state + invariants.** `workOrders[].effectData` (settings,
  header id, `trafficOverride`, `finalPlantingOverride`), `machine.readyTick`,
  `field.soil`/`compaction`, `cropStand` establishment/replant fields,
  `apiaryContracts` with `settlementKind`; `state/invariants.ts` checks
  operation/effectData coupling, machine/operator binding and non-negative
  sweeps.
- **Observation / alert.** `get_field_status` establishment block
  (`observability.ts:341-347`), REI/spray applications (`:308-309`),
  compaction/stone (`:270-271`); `buildObservation` work-order recovery
  alerts naming enabling tools (`lat.md/tools.md:24`).
- **Ledger / NAV settlement.** Fuel/wear posted by scheduler; input purchases
  by `input-market`; pollination contract booking fee/settlement in `bees.ts`
  (`remediation-state.md:39`); harvest quality factors reach lot value at
  `crop-completion.ts:1138-1184` and cash via `sellSpotLot`.
- **Evidence class.** All source-verified.

## Notable gaps

- **SF-07 (Medium):** none of the public read tools publishes pollination
  status or a "place hives" enabling tool, so an agent cannot tell from the
  observable surface that sunflower has a 0.7 sensitivity to hive density.
- The hive mechanic itself is **not** cosmetic: it has two independent live
  callers (flowering tick and harvest completion), satisfying the prompt's
  explicit "boost that only emits a notice is a material finding" test in the
  negative.
