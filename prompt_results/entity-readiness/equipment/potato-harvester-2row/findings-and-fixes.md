# Findings and fixes — `potato_harvester_2row`

All findings are `source-verified` from the current `src/` tree; runtime is **not re-probed**. Severity: Critical = core-loop blocker / state corruption / harness crash / money mint; High = advertised capability dead, materially misleading, economically exploitable or major compliance gap; Medium = partial mechanic, hidden state or material agent friction; Low = localized schema/document/helper drift. No Critical finding was found. Ranked: **5 High, 6 Medium, 3 Low**.

---

## PH2-001 (High) — Harvest activation never checks the bound machine's own crop scope

At order creation the crop-scope check runs only when the caller supplies `headerId` (`tools/registry-work-order-harvest.ts:110-140`); `headerMismatchAtOrder` returns `undefined` when no header is requested (`engine/harvest.ts:309-327`). At activation, `machineCapabilityVerdict` falls back to a fleet-wide `catalog.machines.some(harvestImplementCoversCrop(entry, cropId))` (`engine/scheduler/machine-capability.ts:202-217`), so a combine can be bound to a potato order and the potato lifter can be bound to a sugar-beet/corn/grain order. The `boundEquip` capability check at `:122-140` only asks whether *any* owned machine has `harvest`, not whether this machine covers this crop.

- **Fix:** in `machineCapabilityVerdict`, resolve `boundEquip` (and any configured attachment/header) and require `headerCoversCrop(boundEquip.crop_scope, cropId)` for `operation === 'harvest'` with `effectData.kind === 'harvest_crop'`; replace the `machines.some(...)` fallback with a check on the *bound* machine's catalog entry. Mirror the same check in `createHarvestWorkOrder` so a wrong-crop order never gets a `QUEUED` result.
- **Positive regression:** `harvest_field` on a mature potato field with the bought `potato_harvester_2row` returns `OK` and binds that machine.
- **Negative regression:** the same order with `machineId` of `combine_class7`, or a sugar-beet/corn field with the potato lifter, returns `IMPLEMENT_INCOMPATIBLE` with the crop id and no work order or cash movement.

## PH2-002 (High) — Catalog 2 ac/h and 1.8 m width never reach work-order physics

`catalog/data/equipment.json#machines[id=potato_harvester_2row]` advertises `acres_per_hour: 2` and `working_width_m: 1.8`, but `createOperationWorkOrder` builds the plan from caller-supplied `implementWidthM` (default **6 m**) and `speedKmh` (default **6**) at `tools/registry-work-orders.ts:317-319`, fed into `engine/physics.ts:75-78`. The only `acres_per_hour` reader is `catalog/economics.ts#representativeMachineHoursPerHa:148-163`. The scheduler's `machineWorkRateFactor` (`scheduler/index.ts:598-602`) scales a rate that was never catalog-derived. The agent cannot derive the advertised slow 2 ac/h pass from the machine.

- **Fix:** derive the plan's `OperationPhysics` from the bound machine's catalog entry (`working_width_m`, `working_speed_kph ?? 8`, `acres_per_hour` as an authoritative cap) inside `maybeActivateCropWorkOrder`/`activateOperationWorkOrder`; reject or cap caller `implementWidthM`/`speedKmh` overrides for catalog machines.
- **Positive regression:** a 10-acre potato lift on the 2 ac/h lifter needs ≥5 machine-hours and books the matching acres in the same number of ticks.
- **Negative regression:** a caller passing `implementWidthM: 60` cannot finish a 10-acre field in one phase; the engine-clamped rate still consumes ≥5 hours.

## PH2-003 (High) — A laid-up harvester can still be hitched; no un-lay-up transition exists

`lay_up_machine` stamps `laidUp: true` (`tools/registry/machinery-logistics.ts:768-775`) and the night pass stamps it too (`engine/machinery-system.ts:1030-1040`), but no activation, capability, capacity or scheduler gate reads `laidUp`: it appears only in observation/notices and the cold-exposure skip (`machinery-system.ts:1088-1090`). No tool or year reset ever clears it (grep confirms only two write sites, both setting `true`). The advertised "cannot be hitched without an activation path" and the required non-destructive un-lay-up transition are absent.

- **Fix:** add `if (machine.laidUp === true && machine.layUpYearIndex === state.clock.yearIndex) return { ok:false, code:'MACHINE_LAID_UP', data:{ enablingTool:'unlay_machine' } }` to `machineCapabilityVerdict` and `activateOperationWorkOrder`; add a `unlay_machine` entry in `tools/registry/machinery-logistics.ts` that clears `laidUp`/`layUpRequested` without refunding the 8,500¢; clear `laidUp` at the year seam in `machinery-system.ts`.
- **Positive regression:** after `lay_up_machine`, `activate_work_order` on that machine returns `MACHINE_LAID_UP` naming `unlay_machine`; after `unlay_machine` the order binds and cold exposure resumes.
- **Negative regression:** no path can bind a laid-up machine to a harvest order, and a second lay-up in the same year returns `ALREADY_LAID_UP` without a second charge.

## PH2-004 (High) — Cold-start risk is inverted in status and unreadable in alerts

`coldStartFailureRisk(winterDiesel, freezing)` returns `0.25` for summer diesel in a freeze (`engine/machinery.ts:998-1004`). `get_machinery_status` passes `machine.winterDiesel !== true` as the first argument (`tools/registry/machinery.ts:279-281`), inverting the verdict: summer diesel shows 0, winter diesel shows 0.25. The night pass stores the **fraction** `0.25` in `coldStartRiskPct` (`machinery-system.ts:182-185,233,251,1114`), but the alert compares it against `>= 25` and prints it with `Math.round(...)` as a percent (`engine/observe-alerts.ts:922,927`), so the alert never fires and any display would read 0%.

- **Fix:** pass `machine.winterDiesel === true` at `tools/registry/machinery.ts:281`; standardize storage on percentage points (store `risk * 100`) or convert at both read sites; set the alert threshold to 25 (points) and keep the `*100`/`Math.round` display only in the fraction representation.
- **Positive regression:** a refuelled harvester with summer diesel on a freezing day reports `coldStartRiskPct: 25` and emits a `machine:cold_start` alert naming `refuel`/winter grade.
- **Negative regression:** the same machine with `grade:'winter'` reports 0 and emits no cold-start alert; the breakdown-probability uplift remains consistent with the displayed number.

## PH2-005 (High) — Stone-ingestion downtime is a no-op and stone damage never reaches condition/hazard

On a stony potato lift, `applyCropWorkOrderCompletion` posts a seeded stone-damage bill and a second `rockIngestionOutcome` repair bill (`engine/crop-completion.ts:1305-1347`), and calls `applyHarvestDowntime` (`:1013-1019`). That helper writes only `readyTick` and never sets `outOfService` (`engine/harvest.ts:357-373`); no scheduler/capacity caller reads `readyTick`, and `completeReadyRepairs` only clears `outOfService` (`machinery-system.ts:493-533`). Condition is unchanged, so `breakdownHazard` (`machinery.ts:201-211`) gets no stone-driven uplift, despite the prompt's explicit expectation. The machine is immediately re-dispatchable.

- **Fix:** in `applyHarvestDowntime`, set `outOfService: true` alongside `readyTick` and a `partsStatus`; route the stone-damage cash event through `withRecomputedResale(machine, machine.condition - lossPct)` so condition/resale/hazard move together; charge one aggregated bill (or document both with distinct codes) so the same stone event is not double-posted.
- **Positive regression:** lifting a stone-load-3 potato field writes a condition drop, raises `breakdownHazard`, sets `outOfService` for two days, and posts exactly the published damage amount.
- **Negative regression:** a cleared stone-free field has no downtime, no damage bill and no condition change.

## PH2-006 (Medium) — Storage capacity does not gate harvest acceptance

`storageCapacityAvailable` is live only in `store_root_crop`/logistics (`engine/storage-logistics.ts:229-234`; `tools/registry/storage.ts:711-717,1128-1160`). Harvest settlement appends the lot directly to inventory with `storageStructureId` absent (`engine/crop-completion.ts:1152-1184,1349`; `engine/harvest.ts:418-476`), so a full root store never blocks lifting and offers no enabling tool at lift time.

- **Fix:** in `applyCropWorkOrderCompletion` before minting a root-crop lot, resolve the destination structure, call `storageCapacityAvailable(storedQuantityInStructure(...), structure.capacity)` with the lot converted to the structure's weight unit, and return a `STORAGE_FULL` queue/notice naming `build_root_storage`/`store_root_crop` instead of minting the lot.
- **Positive regression:** a store with room accepts the potato lot and attaches `storageStructureId`.
- **Negative regression:** a full store returns `STORAGE_FULL`, leaves the field stand and inventory unchanged, and discloses the enabling tool.

## PH2-007 (Medium) — Combine calibration and grain settings are invented for the trailed lifter

`calibrate_equipment` accepts `kind:'combine'`/`'tyres'` for **any** machine (`tools/registry/machinery-logistics.ts:76-90,143-149`). `applyCombineLoss` then applies rotor loss and cracked-grain dockage to any harvest lot whose machine has `calibrationDays.combine` or `combineSettings` (`engine/machinery-system.ts:736-820`), and `harvest_field` accepts combine setting args (`registry-work-order-harvest.ts:160-231`). No digger-depth/web-speed/stone-separator seam exists anywhere in `src/`.

- **Fix:** gate `calibrate_equipment` `kind:'combine'` on catalog `kind === 'combine'` (or `grain_tank_bu !== null`) and gate `applyCombineLoss`/`regimeFuelUplift` `combineOverdue` on the same predicate; only add harvester-specific settings if a real seam is modelled.
- **Positive regression:** a genuine combine with out-of-window fan/concave takes the published rotor/dockage haircut with a `COMBINE_SETTINGS_LOSS` notice.
- **Negative regression:** `calibrate_equipment` on `potato_harvester_2row` with `kind:'combine'` returns `IMPLEMENT_INCOMPATIBLE`, and no potato lot receives grain rotor loss.

## PH2-008 (Medium) — Yard repair's skill gate and 4 crew-hours are bypassable by the owner path

`repair_machine` enforces `skill >= 0.5` and calls `updateWorkerDay(... hoursWorked: 4)` only when a **hired** `workerId` is supplied and `vendor === 'yard'` (`tools/registry/machinery-repair.ts:94-116,203-216`). With the default `W-owner` or no worker, the same half-cash yard repair is granted with no skill check and no crew-hour charge, while still consuming a stocked part.

- **Fix:** derive an effective skill for `W-owner` from state (or refuse owner yard repair without a certification/skill seam), and always charge `REPAIR_YARD_LABOUR_HOURS` through the owner/worker day path before applying the half-cash quote.
- **Positive regression:** a hired hand with skill 0.6 completes a yard repair and accrues exactly 4 hours plus overtime pay.
- **Negative regression:** skill 0.4 (or an exhausted/unemployed hand) returns `INSUFFICIENT_SKILL`/`OPERATOR_EXHAUSTED` with unchanged cash, inventory and condition; the owner path no longer gets a free skill bypass.

## PH2-009 (Medium) — Hiring the harvester out pays for a posted offer, not work done

`post_custom_offer`/`record_ancillary_income` settle `rateCents × units` through the ledger with phase/season caps (`tools/registry/finance.ts:1560-1613,1616-...`, `engine/ancillary-income.ts:109-171`). No public tool binds custom work to a completed harvest order, machine id or machine hours, and no `hire_out_machine` tool exists. The "hiring out pays only for work actually done" expectation is unmet, and a posted offer can pay without the harvester leaving the yard.

- **Fix:** require a completed `harvest` work order bound to the harvester (or recorded machine hours) as evidence in `record_ancillary_income` for non-wage custom work; expose a `hire_out_machine` tool that books the job and settles only after completion.
- **Positive regression:** a completed custom potato-lift work order on the harvester pays the quoted rate × units once.
- **Negative regression:** a posted offer with no completed machine work returns `NO_WORK_EVIDENCE` and posts no cash.

## PH2-010 (Medium) — Cure status and grade risk are not disclosed before the lift

`buildObservation`/`get_field_status` expose `stoneLoad` and `trafficabilityReason` (`engine/observe-views.ts:1282-1324`) and frost injury/mud alerts, but no potato cure status, storability, grade-risk or enabling tool. `potatoCureOutcome` grades only at settlement (`engine/crop-quality.ts:89-129,389-409`), and its `storageLossPctPer30Days` (`:85,116,127`) has no consumer — `advanceStoredCropQuality` recomputes monthly loss inline (`:480-483`). The agent cannot see that warm/delayed/stone-laden lifting will downgrade the lot before committing.

- **Fix:** compute a forward cure/grade forecast in `buildObservation` from persisted field soil temperature, `blightPressure`, `daysDelayed` and `stoneLoad`, expose `predictedGrade`/`gradeRisk`/`curingDays`, and consume `storageLossPctPer30Days` in `advanceStoredCropQuality` instead of duplicating the formula.
- **Positive regression:** a warm, 20-day-delayed potato field shows a `sample`-grade risk alert naming `harvest_field`/`store_root_crop` before the pass.
- **Negative regression:** a cool, timely, stone-free field shows no grade-risk alert and matures to `US No. 1` at settlement.

## PH2-011 (Medium) — A partial potato field cannot be booked

`createHarvestWorkOrder` rejects any request where `acres !== field.acres` with `VALIDATION_ERROR` (`tools/registry-work-order-harvest.ts:102-109`), so the expected "partial field stops at the stored boundary" path is unreachable.

- **Fix:** accept `0 < acres <= field.acres`, carry the acres into the work-order plan/coverage (`planZoneOperation` semantics already support sub-field areas) and stop at the stored/booked boundary with a clear `partial` result.
- **Positive regression:** a 5-of-10-acre potato order books 5 acres, mints a 5-acre lot and leaves the rest standing.
- **Negative regression:** `acres > field.acres` or zero returns `CAPACITY_EXCEEDED`/`VALIDATION_ERROR` with no state change.

## PH2-012 (Low) — Refuel manufactures an on-board tank for the trailed lifter

The catalog publishes `fuel_capacity_l: null` for `potato_harvester_2row` (it burns through the tractor). `catalogFuelCapacity` maps a null catalog capacity to `defaultFuelCapacityL('specialist') = 100 L` (`tools/registry/machinery-logistics.ts:505-528`; `engine/machinery.ts:953-968`), so `refuel` gives the lifter a phantom tank and puts it into the fuel/cold-exposure regime that supplies `PH2-004`'s bad readout.

- **Fix:** return `null` from `catalogFuelCapacity` when the catalog explicitly says `null`, and have `refuel` return `REFUEL_UNAVAILABLE` with an enabling tool pointing to the tractor's tank (or yard restock) rather than falling back to a kind default.
- **Positive regression:** `refuel` on `combine_class7` (500 L catalog) fills correctly.
- **Negative regression:** `refuel` on `potato_harvester_2row` returns `REFUEL_UNAVAILABLE` and leaves fuel/cold seams absent.

## PH2-013 (Low) — Used-unit resale mint bypasses the canonical appraisal

`buy_machine` mints `resaleValueCents = used_price × 58 / 100` and `fullConditionValueCents = used_price` (`tools/registry/machinery.ts:438-445`), bypassing `realisticResaleValueCents` (`engine/machinery.ts:305-315`) which would also apply 2000-hour/age depreciation and the 0.25 haircut. The 3,570,000¢ used harvester therefore enters NAV at 2,070,600¢ instead of a depreciated value until the first wear write.

- **Fix:** compute `resaleValueCents` for used acquisitions via `realisticResaleValueCents` with condition 58 and `engineHours: 2000`, keeping `fullConditionValueCents = used_price` as the stable basis.
- **Positive regression:** a used harvester's status `conditionAtResaleCents` equals the engine appraisal and scoring NAV matches it.
- **Negative regression:** buying used never produces a NAV greater than the same machine's immediate sale quote.

## PH2-014 (Low) — Price/reserve helper and schema drift

`leaseMachineCostCents` (`engine/equipment-acquisition.ts:71-76`) is used only as display `totalLeaseCents` (`tools/registry/machinery.ts:823`); the ledger posts 153,000¢ month 1 and schedules 11 more (`:741-779`). `list_machine_auction`/`relist_machine_auction` read `reservePriceCents`/`reserve_price_cents` (`machinery-auction.ts:76-92,365-379`), but neither key is in `tools/input-schema-fallbacks.json`, so the generated closed schema can reject a correct reserve argument before the handler sees it.

- **Fix:** have `lease_machine` post via `leaseMachineCostCents` (or rename the helper to `leaseTotalCents` and document it as display-only); add `reservePriceCents`/`reserve_price_cents` to `TOOL_ARG_KEYS_BY_NAME` for both auction tools and regenerate `input-schema-fallbacks.json`/`api-manifest.json` through the sanctioned scripts.
- **Positive regression:** a provider can send `reservePriceCents` to `list_machine_auction` and a reserve-gated `not_sold` result is produced.
- **Negative regression:** a schema-valid `lease_machine` call produces a 12-month liability wall whose total equals `leaseMachineCostCents(153000, 12)`.
