# Gate 1 - Triggerable and reachable

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `harvest_field` / `create_harvest_work_order` (whole-field and zoned), `start_work_order`, `configure_machine`, `activate_work_order`, `store_root_crop`, `hold_flowers`, `repair_machine`, `calibrate_equipment` |
| Registration/availability predicate | machinery/field_work/storage domains; `machineCapabilityVerdict` (root crop needs a bound scoped lifter or explicit header; flower cuts need a flower-scoped cutter, `flowerHarvestHeaderAllowed`) |
| Handler | `registry-work-order-harvest.ts`; `crop-zones.ts#harvestZone`; `tools/registry/storage.ts#storageToolEntries` |
| Engine mutation | `crop-completion-harvest.ts#applyHarvestCompletion`; `crop-quality.ts#potatoCureOutcome`, `#sugarBeetQuality`; `flower-quality.ts#advanceFlowerQuality`; `infrastructure-assets.ts#flowerCoolingGate` |
| Scheduler/Night caller | `scheduler/index.ts#createSchedulerSystem`; `crop-quality.ts#advanceStoredCropQuality`; flower Night decay |
| Persisted state | root lot grade/moisture/storability, cellar/clamp records, flower lot grade/vase life, cooler setpoints, implement condition/hours |
| Observation/alert | holding-window alerts, frost alerts, cooler temperature/RH, demand cap, scope refusal |
| Recovery action | re-cut/re-lift, cure, cool, sort/cull, repair, custom hire |
| Buyer/disposal gate | `assertLotSaleable`, florist demand, cull/oil buyers |
| Ledger/NAV settlement | harvest lot value, cooler energy, repair, cull disposal |
| Exact source symbol | `crop-zones.ts#harvestZone`; `flower-contract.ts#flowerHarvestReady` |
| Evidence class | source-verified |

**Verdict: PASS for reachability** after the required equipment purchases.
