# Findings and fixes — `baler_hay_equipment`

Source-first audit of the current tree. All code claims are **[source-verified]**; design claims from the prompt/lat docs are **[committed-artifact]**; no dispatcher probe was authorized, so every runtime claim is **not re-probed**. Ranking: Critical = core-loop blocker / state corruption / money mint; High = advertised capability dead, materially misleading or economically exploitable; Medium = partial mechanic / hidden state / agent friction; Low = localized schema or drift.

Severity totals: **Critical 3, High 5, Medium 7, Low 4** (19 findings).

---

## BALER-001 — Critical — Bale orders do not require the baler or the 75 hp floor

**Evidence class:** [source-verified]. `src/farmbench/engine/scheduler/machine-capability.ts:108-140` tests `order.operation` against the whole catalog `fleetCaps`, not the bound machine; the bound-implement check is limited to `spray`/`harvest` (`:119-140`). `src/farmbench/engine/machinery.ts:483-497` enforces `required_power_hp` only when `nextAttachmentId !== undefined`, and `src/farmbench/tools/registry-work-order-activation.ts:852-869` supplies that argument only when the caller passes `attachmentId`. Result: `activate_work_order` with a tractor-only `machineId` and no `attachmentId` binds any machine to `bale_forage`/`bale_straw`, and the 1.5 m implement is never required. `maybeActivateCropWorkOrder` also queues a failed activation instead of preserving the rejection (`tools/registry-work-orders.ts:1517-1522`).

**Fix:** in `machineCapabilityVerdict` (`engine/scheduler/machine-capability.ts:68-220`) require the bound machine or `order.configuredAttachmentId` to resolve to a catalog entry whose `capabilities` include the ordered bale operation and whose `required_power_hp <= power_hp` of the power unit; refuse with `IMPLEMENT_INCOMPATIBLE` including the required hp. In `maybeActivateCropWorkOrder`, only queue capacity failures; preserve hard compatibility failures.

**Positive regression:** bind `utility_tractor_75` + `baler_hay_equipment` as attachment → activation OK, 0.5 h switch charged, bale order completes.
**Negative regression:** bind the same tractor without the baler, or a <75 hp tractor with it → `IMPLEMENT_INCOMPATIBLE` with no state mutation and no queued executable order.

---

## BALER-002 — High — Contractor baling is a paid no-op

**Evidence class:** [source-verified]. `src/farmbench/tools/registry/machinery.ts:1224-1235` maps `service='baling'` to operation `bale_straw`; the field-effect block `:1236-1316` handles only harvest/spray/till/plant, so the `complete` contractor order at `:1369-1402` creates no straw or forage lot. Cash, fuel and wear still post (`:1317-1406`). `[committed-artifact]` prompt §3.9 requires a reachable priced alternative.

**Fix:** in `hire_contractor` (`tools/registry/machinery.ts:1236-1316`) add a `baling` branch that calls `applyForageWorkOrderCompletion` for an active windrow (or `applyFieldOperationCompletion` for straw residue) using a contractor-owned synthetic order and the state-derived windrow moisture/storage, before the cash posting at `:1317`.

**Positive regression:** `hire_contractor service=baling` on a ready alfalfa windrow debits the quoted rate and mints a `hay` lot with quality/moisture provenance.
**Negative regression:** no windrow or wet windrow → specific `NO_FORAGE_STAND`/`PREREQUISITE`, no cash debit and no lot.

---

## BALER-003 — Critical — Wet-bale spontaneous-combustion risk does not exist

**Evidence class:** [source-verified]. Repository-wide search finds no combustion/spontaneous/bale-fire symbol. `src/farmbench/engine/forage.ts:461-484` only applies a 0.75 value factor above target moisture and 0.5 salvage factor; `advanceForageNight` `:368-392` applies a 1.6× spoilage multiplier above 22% moisture and a possible 1-point quality dock, but no fire loss, no nightly hazard draw and no alert. `[committed-artifact]` prompt §3.4/§3.9 require a real Night consequence.

**Fix:** add `combustionRiskPct` to `ForageLotRecord` (`engine/forage.ts:135-150`) derived in `baleForage` from `windrow.moisturePct > profile.targetMoisturePct`; in `advanceForageNight` draw on a dedicated `forage.combustion` stream, consume inventory quantity through `consumeInventoryQuantity`, post the loss via `postLedgerEntry`, and emit a combustion notice with the `manage_forage`/`sell_forage` recovery hint; publish the risk in `manage_forage status` and `forageAlerts`.

**Positive regression:** a bale at 26% moisture loses quantity at Night with a balanced combustion loss posting and an alert naming the recovery action.
**Negative regression:** an 18% bale has zero combustion risk, no loss posting, and identical lot quantity across nights absent normal spoilage.

---

## BALER-004 — High — Field capacity is caller-controlled, not derived from the 1.5 m baler

**Evidence class:** [source-verified]. `src/farmbench/tools/registry-work-orders.ts:316-326` builds the plan from `numberArg(input,'implementWidthM',6)` and `speedKmh` default 6; `engine/physics.ts:66-98` computes area rate from those values. The catalog width 1.5 m (`catalog/data/equipment.json:390`) is never read into the plan; no activation or scheduler step overwrites it.

**Fix:** in `createOperationWorkOrder` (`tools/registry-work-orders.ts:316-326`), resolve the bound/relevant implement from `context.catalog.equipment` or `order.configuredAttachmentId` and use `working_width_m` (1.5 for the baler) and a published baling speed; clamp or reject caller `implementWidthM`/`speedKmh` overrides, and record the source of the width on the order.

**Positive regression:** a 10-acre bale job with the baler at 1.5 m and published speed takes the hours derived from that width and posts matching tractor fuel.
**Negative regression:** passing `implementWidthM: 1000` or `speedKmh: 1000` is ignored or rejected with `VALIDATION_ERROR`; the job cannot complete in one tick.

---

## BALER-005 — High — Sale ignores the persisted bale quality/moisture dock unless a paid lab test exists

**Evidence class:** [source-verified]. `baleForage` writes `valueCentsPerKg` from quality × moisture × salvage and stamps `testedRfv` only after a lab test (`engine/forage.ts:476-511,402-425`), but `sell_forage` (`tools/registry/markets.ts:501-522`) sets `pricePerKg = catalogPrice × (rfv ?? 100)/100` and passes it to `sellSpotLot`, which caps only at 2× the authoritative lot quote (`engine/markets.ts:697-705`). A wet/poor bale with no test still realizes full catalog price.

**Fix:** in `sell_forage` (`tools/registry/markets.ts:501-522`) derive `pricePerKg` from the lot's stored `valueCents`/`quantity` through `spotQuoteForLot`, applying RFV only as the published multiplier on that state-derived quote; refuse or flag a price above the authoritative quote.

**Positive regression:** a 50%-quality wet bale sells at its docked per-kg value; after a paid lab test the RFV multiplier moves the realized price once.
**Negative regression:** omitting the lab test cannot realize the full catalog price on a lot whose stored value is ~half; caller-supplied price keys remain ignored.

---

## BALER-006 — Critical — Cold exposure revalues machines on the full-condition basis, inflating NAV

**Evidence class:** [source-verified]. `src/farmbench/engine/machinery-system.ts:1111-1113` sets `resaleValueCents = fullConditionValueCents(machine) * condition / 100`, bypassing `realisticResaleValueCents`/`appraisalResaleCents` (`engine/machinery.ts:305-315`, `transaction-friction.ts:127-142`) which also apply hours, age and the 25% haircut. `scoreFarmRun` sums the stored `resaleValueCents` (`engine/scoring.ts:461-463`), so a cold-damaged baler can show a *higher* NAV than the previous night.

**Fix:** replace the write in `applyMachineColdExposure` (`engine/machinery-system.ts:1107-1118`) with `withRecomputedResale(machine, condition)` so the single canonical write stamps condition and resale together.

**Positive regression:** after a freezing night an unlaid-up baler's condition and `resaleValueCents` both fall, and the next `sell_machine` quote equals the NAV carrying value basis.
**Negative regression:** no night can increase `resaleValueCents` while condition decreases; `assertStateInvariants` still passes across the year boundary.

---

## BALER-007 — High — Lease expiry is stored but never returns the machine

**Evidence class:** [source-verified]. `lease_machine` stamps `leaseExpiryYearIndex`/`leaseExpiryDay` and schedules 11 payments (`tools/registry/machinery.ts:759-835`), but repository search finds no consumer of those fields beyond `state/land-state.ts:41-42` and the status view. The leased baler persists indefinitely with `resaleValueCents: 0` and `fullConditionValueCents: 0` (`:793-794`). `[committed-artifact]` prompt §3.10 expects a lease return to remove it.

**Fix:** add a Night pass in `createMachinerySystem` (`engine/machinery-system.ts`) that removes machines whose `leaseExpiryYearIndex/Day` ordinal is reached (after final payment settlement) or expose a `return_leased_machine` tool that performs the same state transition with a specific `LEASE_EXPIRED` code.

**Positive regression:** on the expiry day the leased baler disappears from `machinery.machines`, `get_machinery_status`, capacity and NAV; no duplicate lease id can be reissued.
**Negative regression:** before expiry the machine remains usable and priced only through rent postings; returning early emits a specific code and debits nothing extra.

---

## BALER-008 — High — Yard repair half-cash bypasses the skill and crew-hour gate

**Evidence class:** [source-verified]. `src/farmbench/tools/registry/machinery-repair.ts:84-116` applies the `skill < 0.5` refusal and `:200-216` charges 4 crew-hours only when a named non-owner `workerId` is supplied; with `workerId` absent or `W-owner`, `vendor='yard'` proceeds at half the dealer quote (`:193-196`) with no skill check and no labour charge, while still requiring only a spare-parts lot.

**Fix:** in `repair_machine` (`tools/registry/machinery-repair.ts:84-116,200-216`) require a resolved employed worker with `skill >= 0.5` for every `vendor='yard'` repair, charge `REPAIR_YARD_LABOUR_HOURS` to that worker (or to an explicit owner-labour record), and refuse with `INSUFFICIENT_SKILL`/`NO_OPERATOR` otherwise.

**Positive regression:** a skilled hired hand performs a yard repair at half cash plus 4 recorded hours and the machine is down for the published days.
**Negative regression:** omitting `workerId`, naming `W-owner`, or naming a skill-0.4 hand rejects with no cash/parts debit and no condition change.

---

## BALER-009 — Medium — No baler settings or calibration seam

**Evidence class:** [source-verified]. `CALIBRATION_KINDS = ['planter','sprayer','combine','tyres']` (`engine/calibration.ts:35-42`) and intervals `:56-62` have no bale kind; `applyCalibrationConsequences` (`engine/machinery-system.ts:620-715`) handles only spray/plant/tyres. `ForageLotRecord` (`engine/forage.ts:135-150`) has no density/size field. `calibrate_equipment` without a `kind` applies a free +1 condition (`tools/registry/machinery-logistics.ts:64-75`), which a baler owner can repeat.

**Fix:** add a `baler` kind with a published interval to `CALIBRATION_KINDS`/`CALIBRATION_INTERVAL_DAYS` and a bale-setting branch in `applyCalibrationConsequences`; persist `baleDensityPct`/`baleSizeKg` on `ForageLotRecord` from a `manage_forage`/`configure_machine` setting and make them affect `quantityKg`/`valueCentsPerKg` in `baleForage`. Remove or charge the kind-less +1 condition touch-up.

**Positive regression:** a due baler calibration consumes worker hours and improves bale density/size on subsequent lots.
**Negative regression:** uncalibrated baling produces the published lower-density lots; repeating `calibrate_equipment` without a kind cannot raise condition for free.

---

## BALER-010 — Medium — Bale storage is not capacity-gated

**Evidence class:** [source-verified]. `baleForage` charges a per-kg storage fee but never calls `storageCapacityAvailable` (`engine/forage.ts:448-560`); that helper (`engine/storage-logistics.ts:229`) is used only by `tools/registry/storage.ts:711,717,1128,1156`. The only bale-bound is `MAX_FORAGE_LOTS = 24` (`forage.ts:117,468-470`).

**Fix:** in `baleForage` (`engine/forage.ts:466-520`) resolve the destination `storageId` to a `StructureState`, call `storageCapacityAvailable` against occupied kg, and refuse with `STORAGE_FULL` (naming the next storage/action) when capacity is insufficient; count the bale into the structure on success.

**Positive regression:** a barn with room accepts the bale and its capacity line is consumed and visible in `manage_forage status`/`get_storage_status`.
**Negative regression:** a full barn rejects the bale with no inventory lot, no windrow consumption and no cash debit; the windrow stays ready for another destination.

---

## BALER-011 — Medium — Published cut-window advice has no live consumer

**Evidence class:** [source-verified]. `forageCutWindow` (`engine/forage.ts:582-595`) is exported with a no-rain-in-next-3-days rule but repository search finds no caller. Agents see raw forecast subjects in `buildObservation` (`observe.ts:387-394`) and windrow moisture in `manage_forage status`, but no actionable cut-window advice.

**Fix:** call `forageCutWindow` from `manage_forage action=status` (`tools/registry-work-order-forage.ts:103-163`) with the seeded forecast and publish `canCut`/`detail` plus an enabling tool; optionally surface it in `forageAlerts` (`engine/forage.ts:768-815`).

**Positive regression:** with three dry forecast days the status tool advises cutting; with a rain day it names `manage_forage schedule operation=mow_forage` as deferred.
**Negative regression:** no advice is emitted when no windrow/crop is present; the helper's threshold is not silently changed by caller arguments.

---

## BALER-012 — Medium — Generic `bale_forage` work order is a no-op that still burns fuel

**Evidence class:** [source-verified]. `start_work_order` (`tools/registry/scheduler.ts:272-285`) forwards any operation to `createOperationWorkOrder`, which stores no `effectData` for `bale_forage`. `applyFieldOperationCompletion` (`engine/crop-operations.ts:1021-1044`) only settles `effectData.kind === 'forage_field'` forage orders, and `applyCropWorkOrderCompletion` also requires effectData, so the order completes with fuel/wear posted (`engine/scheduler/index.ts:1577-1585`) but no lot.

**Fix:** in `createOperationWorkOrder` (`tools/registry-work-orders.ts:184-297`), require a `forage_field` plan for `bale_forage` (as `manage_forage` supplies) and reject generic creation with `ENABLING_TOOL_REQUIRED: manage_forage`, or synthesize the same effectData from state.

**Positive regression:** `manage_forage schedule operation=bale_forage` produces a lot on completion.
**Negative regression:** `start_work_order operation=bale_forage` without forage context rejects before any work order or fuel/wear posting.

---

## BALER-013 — Medium — Bale output ignores condition and zone coverage

**Evidence class:** [source-verified]. `machineWorkRateFactor` only scales productive hours (`engine/scheduler/index.ts:598-602`), so low condition delays completion rather than reducing bale quantity; `baleForage` computes `quantityKg` from `order.acres × yieldKgHa` (`engine/forage.ts:485-495`). `bale_straw` uses the entire field's `residueKgHa × field.acres` (`engine/crop-operations.ts:1279-1282`) regardless of `order.acres`/zone coverage and clears all residue (`:1301`).

**Fix:** pass the completed work fraction and a condition-derived quality/quantity factor from scheduler settlement into `applyForageWorkOrderCompletion`/`baleForage`; in `applyFieldOperationCompletion`'s straw branch use `order.acres / field.acres` and remove only the corresponding residue share.

**Positive regression:** a 50% zone bale order produces roughly half the lots/residue removal of a full-field order; a condition-45 baler makes fewer bales than a condition-90 baler over the same hours.
**Negative regression:** repeating a partial bale order cannot mint more than the field's standing windrow/residue; no single order clears residue outside its acres.

---

## BALER-014 — Medium — Phantom baler fuel and two diesel price bases

**Evidence class:** [source-verified]. `fuelCapacityFor` correctly returns null for implements (`engine/machinery-system.ts:407-414`), but `fuelRateLPerHour` falls back to 12 L/h for a bound baler-kind machine (`:379-397`) and `postWorkOrderCosts` debits that burn (`engine/scheduler/index.ts:1212-1247`). `refuel` manufactures a 100 L tank for an implement via `defaultFuelCapacityL()` (`tools/registry/machinery-logistics.ts:232-236`), enabling cold exposure on a machine with no onboard fuel. Work fuel is priced at a fixed 120+15¢/L (`scheduler/index.ts:1200-1209`) while the Night tank draw uses the catalog/shock/macro quote (`engine/machinery.ts:843-874`).

**Fix:** in `workOrderFuelBurnL`/`postWorkOrderCosts` resolve the tractor power unit for a bale operation and price at `dieselQuoteCentsPerL` + delivery; in `refuel` refuse implements with `fuel_capacity_l === null` unless a tractor id is supplied; make both paths use one quote function.

**Positive regression:** a baler-only order is refused with `POWER_UNIT_REQUIRED`; binding the 75 hp tractor charges its 7 L/h catalog burn at one consistent delivered price.
**Negative regression:** no baler tank exists after a refuel attempt on the implement; fuel cash debits match the tank draw basis.

---

## BALER-015 — Low — Moisture bands drift from the stated intent

**Evidence class:** [source-verified] vs [committed-artifact]. Prompt §3.4 states alfalfa cut at 20–30% must reach 15–18%; `FORAGE_CROPS.alfalfa.targetMoisturePct = 18` and `beginForageCut` seeds 55–88% (`engine/forage.ts:29-36,263-265`), with a single `<= target` threshold and no 15% floor.

**Fix:** publish an explicit `safeMoistureBandPct: [15,18]` and `cutMoistureBandPct: [20,30]` on `FORAGE_CROPS` (or update the design text to the implemented bands), and use the band in `advanceCuring` and `baleForage`'s `moistureFactor`.

**Positive regression:** a 17% windrow is `ready`; a 14% or 19% windrow is reported with the band-specific reason.
**Negative regression:** no caller-supplied moisture value can mark a windrow ready; the published band matches the status readout.

---

## BALER-016 — Low — `buy_machine` schema omits factory-option arguments

**Evidence class:** [source-verified]. `parseAcquisitionOptions` reads `options`/`optionIds`/`option_ids` (`tools/registry/machinery.ts:136-166`), but the generated fallback key set for `buy_machine` in `tools/input-schema-fallbacks.json` contains none of them.

**Fix:** add `options`, `optionIds`, `option_ids` to the `buy_machine` and `lease_machine` entries in `tools/input-schema-fallbacks.json` (and regenerate the schema manifest).

**Positive regression:** a provider can send `options: ['wheel_ballast_package']` and see the stamped weight and price delta.
**Negative regression:** an unknown option id still returns `VALIDATION_ERROR`; the dispatcher schema accepts the documented aliases.

---

## BALER-017 — Low — `machineWorkRateFactor` clamps below-ground condition to 0.8

**Evidence class:** [source-verified]. `machineWorkRateFactor` (`engine/machinery.ts:213-221`) maps condition <40 to 0.8 via `Math.max(40, condition)`; grounding is enforced separately by `machineGrounded` at activation (`tools/registry-work-order-activation.ts:118-128`), so no bale actually runs below 40. The prompt's "grounded below 40" is therefore true only through the other gate.

**Fix:** make `machineWorkRateFactor` return 0 for `condition < GROUNDED_CONDITION` and keep `machineGrounded` as the binding gate, or rename/document the existing clamp so callers cannot mistake 0.8 for an available baler.

**Positive regression:** a condition-39 baler has work-rate 0 and cannot progress.
**Negative regression:** a condition-70 baler keeps work-rate 1; activation still returns `MACHINE_OUT_OF_SERVICE` for grounded machines.

---

## BALER-018 — Low — Auction relist fee is charged on relist, not on failed sale

**Evidence class:** [source-verified]. `AUCTION_RELIST_COST_CENTS = 7500` (`engine/machinery.ts:1115`) is debited by `relist_machine_auction` (`tools/registry/machinery-auction.ts:391-421`); the `reserve_not_met` branch only records `not_sold` with `relistFeeCents` as informational data (`:199-220`).

**Fix:** either post the 7,500¢ fee in the failed-sale branch of `settle_machine_auction` and stop charging it again in `relist_machine_auction`, or update the published description/intent to state the fee is charged at relist.

**Positive regression:** a failed auction debits exactly 7,500¢ once; relisting debits nothing additional.
**Negative regression:** a successful first auction never posts a relist fee; ledger stays balanced.

---

## BALER-019 — Medium — A blocked wet bale still completes and charges fuel/wear

**Evidence class:** [source-verified]. `baleForage` rejects a non-ready windrow with `PREREQUISITE` (`engine/forage.ts:461-465`) and `applyForageWorkOrderCompletion` emits `FORAGE_BALE_BLOCKED` but returns the state with the order still `complete` (`:650-659`). The scheduler has already posted fuel and wear for that order (`engine/scheduler/index.ts:1566-1585`).

**Fix:** make `applyForageWorkOrderCompletion` return a structured block result that `runScheduler` uses to revert the order to a resumable paused/queued state and skip/credit the fuel and wear posting for that tick, or gate bale activation on windrow readiness before dispatch.

**Positive regression:** an unripe windrow pauses the order with `FORAGE_BALE_BLOCKED`, zero bale lot and zero fuel/wear debit.
**Negative regression:** a ready windrow completes, mints one lot and posts the normal fuel/wear once.
