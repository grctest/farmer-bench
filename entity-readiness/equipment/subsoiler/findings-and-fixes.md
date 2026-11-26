# Subsoiler findings and fixes

All findings are **source-verified** against current `src/` (exact symbols below). No runtime probe, `bun test`, or provider call was run; runtime is **not re-probed**. Ranking: Critical (core-loop blocker/state corruption/money mint), High (advertised capability dead, materially misleading, economically exploitable, major compliance gap), Medium (partial mechanic, hidden state, material friction), Low (localized drift).

## Ranking summary

| Severity | IDs |
|---|---|
| Critical | — |
| High | SUB-01, SUB-02, SUB-03, SUB-04, SUB-05, SUB-06, SUB-07 |
| Medium | SUB-08, SUB-09, SUB-10, SUB-11, SUB-14 |
| Low | SUB-12, SUB-13 |

No Critical finding was raised: the catalog/acquisition/wear/repair/auction/compaction chain does reach real state, so this is not a dead entity. High findings are the gaps that make the *specific* deep-tillage semantics false.

---

## SUB-01 (High) — Work-order capacity is caller-supplied, not derived from the 3 m subsoiler, draft or depth

- **Evidence:** `tools/registry-work-orders.ts#createOperationWorkOrder:316-326` sets `implementWidthM: numberArg(input,'implementWidthM',6)` and `speedKmh: numberArg(input,'speedKmh',6)`; `engine/physics.ts#planOperation:66-78` derives `areaRateAcH` only from width × speed × efficiency; `registry-work-order-activation.ts:876-879` uses catalog `working_width_m` only as `transportWidthM`; no `draft` or `depth` input exists anywhere in `src/`.
- **Impact:** The catalog's 3 m working width has no effect on acres/hour or fuel; a caller can declare 6 m/6 kph (the default) and the 3 m implement works at twice its plausible rate. Economics are caller-controlled.
- **Fix:** In `createOperationWorkOrder` (`tools/registry-work-orders.ts:316`), resolve `implementWidthM`/`speedKmh` from the bound catalog attachment (`catalog.equipment.machines` entry for `attachmentId`) and apply a high-draft/depth slowdown for `operation === 'till'`; echo caller overrides into `ignoredArgs` rather than using them. Add a catalog-derived `working_speed_kph`/draft field for the subsoiler row and validate it in `catalog/equipment.ts#validateMachine:200`.
- **Positive regression:** A `till` order bound to `subsoiler` plans ≈half the acres/hour of a 6 m implement, and fuel per acre rises accordingly.
- **Negative regression:** A caller passing `implementWidthM=60`, `speedKmh=60` still gets the catalog 3 m/draft-derived plan; no capacity inflation.

## SUB-02 (High) — No working-depth or shank-spacing seam; any `till` pass claims the same relief

- **Evidence:** `engine/scheduler/work-orders.ts#WorkOrderEffectData:86-220` has no `till` variant; `engine/crop-operations.ts#machinePhysicsForOrder:96-140` reads only weight/tyre/lane; `applyFieldOperationCompletion` till branch (`:1091-1105`) computes `compacted = min(1, compaction*0.7*policy.compactionFactor + uplift)` for every pass. `depthIn/depthMm` are admitted by `tools/input-schema-fallbacks.json` but consumed only for planting (`registry-work-order-planting.ts:606`) and irrigation (`registry-work-orders.ts:1220`). `FieldState` has no depth-layer field (`state/field-state.ts:43,61`).
- **Impact:** A shallow pass and a correctly deep pass produce identical compaction relief; an agent can label work "deep ripped" (`instructionText`) with no depth-consequence distinction. This is the defining deep-tillage mechanic.
- **Fix:** Add a `till_soil` variant to `WorkOrderEffectData` with `workingDepthCm` and `shankSpacingCm`; consume both in `applyFieldOperationCompletion` (`:1091`) and `machinePhysicsForOrder` (`:96`) so relief scales with depth reaching the compacted layer and fuel/wear scale with draft; validate bounds in `state/foundation-seams.ts#MACHINE_PHYSICS_BOUNDS`. Store a depth-tiered compaction value on `FieldState` and read it in harvest grading (`crop-completion.ts:921`).
- **Positive regression:** A pass at 45 cm with validated spacing reduces deep compaction and raises next crop's grading factor; a 10 cm pass does not.
- **Negative regression:** An invalid/spacing-conflicting pass is rejected with a specific code and leaves `field.compaction` unchanged.

## SUB-03 (High) — Scheduler auto-dispatch bypasses the 150 hp implement floor

- **Evidence:** `checkMachineConfigure` (`engine/machinery.ts:463-497`) enforces `required_power_hp` only when called; `tools/registry-work-order-activation.ts:852-868` calls it, but `engine/scheduler/machine-capability.ts#machineCapabilityVerdict:68-220` (the single gate for auto-dispatch, `scheduler/index.ts:748-753, 852`) never does. `maybeActivateCropWorkOrder` downgrades an `IMPLEMENT_INCOMPATIBLE` activation to `QUEUED` (`registry-work-orders.ts:1517-1532`), after which the scheduler rebinds any capable machine.
- **Impact:** A queued `till` order can be dispatched to an underpowered tractor; the specific rejection is cosmetic.
- **Fix:** In `machine-capability.ts#machineCapabilityVerdict:68`, resolve the bound attachment's `required_power_hp`/`capabilities` from the catalog and call the shared `checkMachineConfigure`, returning `IMPLEMENT_INCOMPATIBLE` with the hp reason; alternatively stop queueing on `IMPLEMENT_INCOMPATIBLE` in `registry-work-orders.ts:1517`.
- **Positive regression:** An underpowered tractor + subsoiler order stays queued with `enablingTool: 'activate_work_order'` and never progresses.
- **Negative regression:** A 150 hp tractor + subsoiler order binds and completes.

## SUB-04 (High) — 3 m implement can till unattached

- **Evidence:** `resolveMachineBinding` (`registry-work-order-activation.ts:753-794`) validates only when `attachmentId` is supplied; `checkMachineConfigure` (`machinery.ts:483-509`) guards both the power and capability checks on `nextAttachmentId !== undefined`. No other path requires an attachment for `till`.
- **Impact:** An agent can activate a `till` order with a tractor alone, with no subsoiler attached, yet still claim tillage effects.
- **Fix:** In `registry-work-order-activation.ts#resolveMachineBinding:753`, require an attachment whenever the operation needs a tractor-mounted implement (catalog `mount === 'tractor'` and `capabilities.includes(operation)`); return `IMPLEMENT_INCOMPATIBLE` with `reason: 'attachment required for till'` when absent.
- **Positive regression:** Activating `till` without `attachmentId=subsoiler` returns `IMPLEMENT_INCOMPATIBLE` naming the required implement, with no state change.
- **Negative regression:** Attaching the subsoiler to a 150 hp tractor succeeds and charges 0.5 h.

## SUB-05 (High) — Phantom 100 L fuel tank created on the subsoiler by `refuel`

- **Evidence:** `tools/registry/machinery-logistics.ts#catalogFuelCapacity:506-527` returns `entry.fuel_capacity_l ?? defaultFuelCapacityL(entry.kind)`; because the subsoiler row has `fuel_capacity_l: null` (`catalog/data/equipment.json:380`), this yields `defaultFuelCapacityL('tillage') = 100` (`machinery.ts#defaultFuelCapacityL:953`). `refuel` (`:240-243`) stamps `fuelTankL`, entering the fuel/cold regime. The engine-side `fuelCapacityFor` (`machinery-system.ts:407-413`) correctly returns `null` for the same row — the two authorities disagree.
- **Impact:** The implement gains an on-board fuel regime it must not have, phantom fuel burn and cold-exposure/wear, contradicting the prompt's no-phantom-fuel requirement; it also makes SUB-09's dead seam appear live only if the agent pays to refuel.
- **Fix:** Change `catalogFuelCapacity` (`machinery-logistics.ts:506`) to return `entry.fuel_capacity_l` directly (null for implements) and have `refuel` reject with `NO_FUEL_TANK` when the catalog capacity is null; delegate to `machinery-system.ts#fuelCapacityFor` as the single authority.
- **Positive regression:** `refuel(machineId=<subsoiler>)` returns `NO_FUEL_TANK`, no `fuelTankL` stamped, no cold-exposure loss.
- **Negative regression:** `refuel(machineId=<150 hp tractor>)` still fills its catalog 200 L tank and enters the fuel regime.

## SUB-06 (High) — Lease never returns; leased-machine sale/auction guards are dead

- **Evidence:** `lease_machine` (`tools/registry/machinery.ts:683-838`) returns `leased: true`, `leaseExpiryYearIndex/Day` only in result `data` (`:820-836`); the machine record (`:785-811`) never sets `leased`, `leaseExpiryYearIndex` or `leaseExpiryDay` (fields exist in `state/land-state.ts:38-42`). No night handler removes leased machines. `list_machine_auction` guards on `machine.leased === true` (`machinery-auction.ts:44-50`) and `sell_machine` (`machinery.ts:511-631`) has no leased guard at all.
- **Impact:** After 12 payments the subsoiler remains in the fleet for free indefinite use and can be listed/auctioned despite the advertised guard.
- **Fix:** Stamp `leased: true`, `leaseExpiryYearIndex`, `leaseExpiryDay` on the machine in the lease handler (`machinery.ts:785`); add a night lease-return pass in `machinery-system.ts#createMachinerySystem` that removes the machine when the expiry day passes (or sets `outOfService` with a return notice); add the same `leased === true` guard to `sell_machine` (`machinery.ts:517`).
- **Positive regression:** On the lease expiry day the subsoiler leaves the fleet with a `LEASE_RETURNED` notice; `sell_machine`/`list_machine_auction` on a leased machine return `LEASED_MACHINE`.
- **Negative regression:** An owned subsoiler still sells and auctions normally.

## SUB-07 (High) — Scheduled maintenance is an ungated full-condition reset

- **Evidence:** `schedule_maintenance` (`tools/registry/machinery.ts:639-676`) only deduplicates a pending request; `runScheduledMaintenance` (`machinery-system.ts:1139-1234`) sets condition to 100 for every scheduled machine at `2% of value + 12,000¢`. `machineHoursUntilService`/`machineServiceOverdue` (`machinery.ts#machineHoursUntilService:156`, `#machineServiceOverdue:405`) only feed breakdown uplift (`machineryNeglectUpliftPct:416`), not the service gate.
- **Impact:** Any agent can pay a flat fee each Evening to fully restore condition, defeating wear, breakdown and repair economics on the subsoiler.
- **Fix:** Gate `schedule_maintenance` (`machinery.ts:645`) on `machineServiceOverdue(machine) || machine.odometerKm - lastServiceOdometerKm >= MACHINE_SERVICE_DISTANCE_KM`, and in `runScheduledMaintenance` (`machinery-system.ts:1151`) cap `appliedGain` to the condition actually lost since the last service; reject with `SERVICE_NOT_DUE` and preserve state otherwise.
- **Positive regression:** Service ordered after 100 h (or 500 km) restores condition and resets `lastServiceEngineHours`; deferred cash emits `MAINTENANCE_DEFERRED`.
- **Negative regression:** Service ordered at 10 h returns `SERVICE_NOT_DUE` with no ledger posting and no condition change.

## SUB-08 (Medium) — Yard-repair skill/crew gate skippable without `workerId`

- **Evidence:** `tools/registry/machinery-repair.ts#repair_machine:84-116` applies the `skill < 0.5` check only when a `workerId` resolves; `:203-216` charges the 4 h `REPAIR_YARD_LABOUR_HOURS` only when `worker !== undefined`. With no `workerId`, `vendor: 'yard'` still gets half cash (`quotedCents / 2`, `:193-196`).
- **Impact:** The advertised "yard repair at half cash only with skill ≥0.5 and 4 crew-hours" is not enforced for owner-only or unspecified-worker farms.
- **Fix:** In `machinery-repair.ts:94`, require a resolved, employed, non-injured, non-fatigued worker with skill ≥0.5 for `vendor === 'yard'`; return `NO_OPERATOR`/`INSUFFICIENT_SKILL` otherwise, and always charge `REPAIR_YARD_LABOUR_HOURS`.
- **Positive regression:** Yard repair with a skilled hired hand posts half quote plus 4 h pay and consumes a spare part.
- **Negative regression:** Yard repair with no worker or skill 0.4 returns a specific rejection and posts nothing.

## SUB-09 (Medium) — Cold-start/cold-exposure dead for an unfueled subsoiler

- **Evidence:** `applyMachineColdExposure` skips `machine.fuelTankL === undefined` (`machinery-system.ts:1086-1087`) and the tick's `coldRisk` requires a positive tank (`:182-185`); the subsoiler's catalog `fuel_capacity_l` is null (`equipment.json:380`). The 6-night cap and 8%/night loss (`:1097-1103`, `machinery.ts#machineColdExposureLossPct:1011`) therefore never touch it unless SUB-05's phantom tank is created.
- **Impact:** The 8,500¢ lay-up has no condition-preservation effect for the implement; frozen-ground blocking still works (stage 3), but cold exposure/cold start is misleading here.
- **Fix:** Either exclude `lay_up_machine` for machines with no onboard fuel (return `LAY_UP_NOT_APPLICABLE`, no charge) or add a implement-specific frost/seal exposure seam in `applyMachineColdExposure` that scales with `machine.laidUp` and 6-night cap, consuming `machineColdExposureLossPct` for all machines.
- **Positive regression:** A laid-up subsoiler avoids the implement frost-exposure loss and the year-tagged stamp is observable.
- **Negative regression:** An unfueled, unlaid subsoiler left in a freeze either has no advertised exposure charge (if scoped out) or takes the bounded loss (if wired) — but not a paid no-op lay-up.

## SUB-10 (Medium) — Attach/switch 0.5 h not charged as time or fuel

- **Evidence:** `checkMachineConfigure` computes 0.5 h and 4 km (`machinery.ts#checkMachineConfigure:514-520`); `configure_machine` only adds `switchKm` to an order's `totalDistanceKm/remainingDistanceKm` (`machinery-configure.ts:361-391`); no operator-hours or fuel posting occurs (result reports `plannedOnly: true` at yard).
- **Impact:** The advertised attachment-time cost does not reduce productive hours or cash.
- **Fix:** In `machinery-configure.ts:375-389`, when a live order is affected, reduce its remaining hours/`lastProgressHours` budget by `check.switchHours` and post the corresponding fuel/wear via `scheduler/index.ts#postWorkOrderCosts`; keep `plannedOnly` yard previews non-mutating.
- **Positive regression:** Mid-order attachment of the subsoiler reduces productive hours by 0.5 and posts one extra fuel charge.
- **Negative regression:** A yard-only configure changes no cash or hours and is labelled `plannedOnly`.

## SUB-11 (Medium) — Deep ripping has no drainage or rooting-depth consequence

- **Evidence:** `applyFieldOperationCompletion` till writes only `compaction`, residue, soil OM/pH, weed seedbank, P-stratification and last-tillage stamps (`crop-operations.ts:1091-1180`). `FieldState` has `compaction?: number` and `drainage?: FieldDrainage` but no rooting-depth field (`state/field-state.ts:43,61`); `tile-drainage.ts#drainedWaterloggingFactor` is independent of tillage. Compaction does reach harvest quality (`crop-completion.ts:921`) and NAV (`scoring.ts:347`), so the crop link is real but depth-blind.
- **Impact:** The "root-zone effect / improves drainage" promise is a record-only claim; yield response is a single generic compaction scalar.
- **Fix:** Add a `deepCompaction`/`rootingDepthCm` field to `FieldState`, scale it by validated till depth in `applyFieldOperationCompletion`, and consume it in `soil.ts#waterStress`/`nutrientSufficiency` or `agronomy.ts` yield path; add a signed NAV bucket in `scoring.ts#environmentalQualityBreakdown`.
- **Positive regression:** A deep rip lowers deep compaction and raises subsequent crop water/nutrient uptake measurably in score.
- **Negative regression:** A shallow pass leaves deep compaction and drainage unchanged.

## SUB-12 (Low) — `dieselQuoteCentsPerL` location/drift and provisional 120¢/L claim

- **Evidence:** Prompt §4 cites `engine/fuel-pricing.ts#dieselQuoteCentsPerL`, but the symbol is `engine/machinery.ts#dieselQuoteCentsPerL:843`; `fuel-pricing.ts` exports `DIESEL_PRICE_CENTS_PER_L:10` and `fuelDeliveryCostCents:30`. `dieselQuoteCentsPerL` prefers a catalog diesel base price, so 120¢/L is a fallback, not a fixed price.
- **Fix:** Correct the prompt/lat source link to `machinery.ts#dieselQuoteCentsPerL` and describe 120¢/L as the published fallback; no engine change required.
- **Positive regression:** A catalog diesel price change moves `refuel` quotes; missing catalog falls back to 120¢/L plus 15¢/L delivery.
- **Negative regression:** Documentation audit finds no source link pointing at a nonexistent symbol.

## SUB-13 (Low) — Breakdown hazard cap drift

- **Evidence:** `breakdownHazard` caps at 0.25 (`machinery.ts#breakdownHazard:201-211`); the machinery tick adds neglect/cold then caps the combined probability at 0.6 (`machinery-system.ts:204-217`). Prompt §3 stage 6 describes "min(.25, …) capped at 0.6", conflating the two layers.
- **Fix:** Document the two-stage cap explicitly (helper 0.25, engine 0.6) in the relevant source doc comment/lat link; no behavior change.
- **Positive regression:** A worn, overdue, summer-fuel machine in freeze has combined hazard reported ≤0.6.
- **Negative regression:** Standalone `breakdownHazard` never exceeds 0.25.

## SUB-14 (Medium) — Machinery notices lack enabling-tool disclosure

- **Evidence:** `NOTICE_TOOL_BY_CODE` (`engine/observe-alerts.ts:1495-1515`) maps `MACHINE_BREAKDOWN`, `DUE_SERVICE`, `OVERDUE_ORDER`, etc., but not `FUEL_RESERVE_LOW` (`machinery.ts#FUEL_RESERVE_LOW_ALERT_CODE:877`), `MACHINE_COLD_EXPOSURE`, `MACHINE_LAID_UP` or `REPAIR_COMPLETED`. `noticeEnablingTool` (`:1550`) therefore returns undefined for them.
- **Fix:** Add mappings in `observe-alerts.ts#NOTICE_TOOL_BY_CODE` for those codes → `get_machinery_status`/`refuel`/`lay_up_machine`/`activate_work_order`, validating with `isRegisteredToolReference` (already used).
- **Positive regression:** A low-fuel or cold-exposure alert names the next actionable tool in the observation prompt.
- **Negative regression:** Unknown codes still return undefined rather than a phantom tool.
