# Gate 2 - Immediate and stateful

The first material effect of each failure must change persisted field water,
soil moisture, crop, livestock water, pivot/well/pump/structure condition or
liability. All rows are **source-verified** unless marked.

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `irrigate_field`, `winterise_irrigation`, `repair_burst_pipe`, `manage_water_ops`, `manage_livestock` water actions, `repair_infrastructure_asset`, `repair_structure`, `recalibrate_sensor` |
| Registration/availability predicate | Phase `M/A/E` for mutations; no farm-state filter. Irrigation orders must bind a capable pivot (`machineCapabilityVerdict`). |
| Handler | `src/farmbench/tools/registry/field-work.ts`, `src/farmbench/tools/registry-work-orders.ts#createIrrigateWorkOrder`, `#createWinteriseIrrigationWorkOrder`, `src/farmbench/tools/registry/infrastructure.ts`, `src/farmbench/tools/registry/water-operations.ts` |
| Engine mutation | `water-rights.ts#applyIrrigateCompletion`, `#applyWinteriseCompletion`, `agronomy.ts` burst stamp, `machinery-system.ts` pivot wear/fire, `water-operations.ts#servicePivot`, `#installTroughHeater`, `#advanceWaterOpsNight` |
| Scheduler/Night caller | `scheduler/index.ts#createSchedulerSystem`; `labor-system.ts#runNightDomainPasses`; `agronomy.ts`; `machinery-system.ts` |
| Persisted state | See per-chain table below |
| Observation/alert | `PIPE_BURST_ACTIVE`, `BURST_PIPE`, `PIVOT_UNIFORMITY`, `IRRIGATION_OVERAPPLICATION`, `WATER_CALLER_INPUT_IGNORED`, `IRRIGATION_CAPACITY_CLAMPED`, `STOCK_WATER_FROZEN`, `PUMP_DEPENDENT_ORDER_BLOCKED`, `FROST_PROTECTION_RESULT` |
| Recovery action | Repair burst/well/pump/structure, winterise, service pivot |
| Buyer/disposal gate | Sale of crop lots and assets reads the same persisted condition/grade |
| Ledger/NAV settlement | Each mutation posts to the ledger in the same handler (see below) |
| Exact source symbol | `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion` |
| Evidence class | source-verified |

**Verdict: PASS** for the primary water mutations; the pump-after-dispatch
notice is the exception because it does not mutate the order or delivery.

## Persisted before/after chains

| Trigger | Before | First persisted mutation | Ledger / NAV |
|---|---|---|---|
| `irrigate_field` completes (`applyIrrigateCompletion`) | `field.soil.waterMm = W`, right `usedMl = U`, no event | `soil.waterMm = min(fieldCapacity, W + effectiveMm)`; every zone `soilWaterMm` updated; `right.usedMl = U + volumeMl`; `irrigationEvents += IRR-<orderId>` (capped 400); `lastIrrigationYearIndex/Day` stamped [source-verified] | `utilities` debit / `cash` credit of `irrigationEnergyCostCents`; `finance.cashCents` from the ledger |
| Burst at Night (`agronomy.ts` → `applyBurstToField`) | no `burstUntilDay` | `field.burstUntilDay = absoluteDay + 21`, `burstCostPosted = true`; `BURST_PIPE` notice once per field-year [source-verified] | `repairs` debit / `cash` credit 65,000c via `settleAgronomyCharges` with once key `settlement:burst-irrigation-repair:<field>:<year>` |
| `winterise_irrigation` | no winter stamp | work order created/completed; `field.winterisedYearIndex/Day` stamped by `applyWinteriseCompletion` [source-verified] | `utilities` debit / `cash` credit 6,000c posted in the tool handler |
| `manage_water_ops pivot` (`servicePivot`) | `pivotUniformityPct` absent or low | `pivotUniformityPct = min(100, current + 8)` or 95 when unmetered [source-verified] | `repairs` debit / `cash` credit 6,000c |
| `manage_water_ops trough` (`checkStockWater`) | trough check history, herd reserve | `troughChecks += record` (capped 24); frozen notice; `stockWaterClearDay` when clear [source-verified] | `utilities` debit / `cash` credit 600c only when frozen and affordable |
| `manage_water_ops heater` (`installTroughHeater`) | no heated trough | `heatedTroughs += herdId` (cap 16) and herd `waterQuality.heated = true` [source-verified] | `repairs` debit / `cash` credit 3,500c |
| `manage_water_ops frost` (`armFrostProtection`) | no arm | `waterOps.frostArms += FROST-...` (cap 24, 4/night) [source-verified] | `crop_protection` debit / `cash` credit 18,000c |
| Frost resolution (`advanceWaterOpsNight`) | arm unresolved | arm `resolved = true`; `field.frostGuardOrdinal = today`, `frostGuardSurvivalFactor = 0.7` or `0.85`; `FROST_PROTECTION_RESULT` notice [source-verified] | no posting (already paid at arm) |
| `repair_burst_pipe` | burst stamp | stamp and `burstCostPosted` cleared by `clearBurstFromField` [source-verified] | No second charge when Night already posted; otherwise 65,000c `repairs`/`cash` |
| `repair_infrastructure_asset` | well/pump `failed=true` | `failed=false`, `conditionPct=100`, inspection stamps [source-verified] | `repairs` debit / `cash` credit `repairCostCents` (15% of registration = 15,000c for well/pump) |
| `manage_livestock water repair` | `water_system.condition` 70 | structure condition 100 [source-verified] | `repairs` debit / `cash` credit max(25,000, basis×gain/100) |
| Pivot machine works an order | machine condition/engine hours | `applyMachineWear`: condition down ≤5 points per tick, engine hours up; fuel tank drawn; breakdown may set `outOfService`, `readyTick`, `repairTimeDays` [source-verified] | Fuel and wear post through `scheduler/index.ts#postWorkOrderCosts` |

## Defect on this gate

**Pump failure after dispatch is not stateful on the order.** The Night pass
`infrastructure-assets.ts#applyPumpDependentOrderExposure` only appends a
`PUMP_DEPENDENT_ORDER_BLOCKED` notice for active/reserved irrigation orders. It
does not pause the order, and `water-rights.ts#applyIrrigateCompletion` never
calls `pumpDependentOrdersGate`; the well-capacity math reads `WaterState.wells`,
not the failed infrastructure asset. The order therefore completes and delivers
water while the notice says it is blocked (see `findings-and-fixes.md`
FB-11-03).
