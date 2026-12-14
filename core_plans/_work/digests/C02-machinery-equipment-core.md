# Digest C02 - machinery-equipment-core
Scope: 14 audits (entity-readiness/equipment: grain header, grain truck, greenhouse, pivot, lime spreader, mechanical weeder, milking parlour, mulcher, 16-row and 8-row planters, potato harvester, potato planter, pull-type sprayer, roller). Severity totals: C0 H2 M43 L38 I0.
Audits digested: grain-header-20ft, grain-truck-25t, greenhouse, irrigation-pivot, lime-capable-spreader, mechanical-weeder, milking-parlor, mulcher, planter-16row, planter-8row, potato-harvester-2row, potato-planter-4row, pull-type-sprayer-60ft, roller

## Clusters
### K1. Header/field capability resolves against the catalog, not an owned, delivered fleet record (H1 M1 L1; 3 findings across 2 audits)
- Root cause: Tool/work-order paths look up the equipment catalog and skip the fleet ownership, delivery and grounding checks that the attachment branch performs, so a machine can be mounted, inspected or winterised without ever being bought or delivered.
- Modules/files: `machinery-configure.ts` (172-201), `registry-work-order-activation.ts` (1400-1455), `machine-capability.ts` (199-236), `machinery-system.ts#workingHeaderMachineId`, `registry-work-orders.ts#createWinteriseIrrigationWorkOrder`, `field-work.ts` (inspect_pivot).
- Representative findings: `grain-header-20ft#GH-03` - Header can be bound without an owned, delivered fleet record; `irrigation-pivot#PIV-F01` - Winterisation is field-level and not bound to the pivot; `irrigation-pivot#PIV-F02` - inspect_pivot needs no owned pivot
- Fix sketch: Resolve against `state.machinery.machines` first in all three paths; refuse with `UNKNOWN_MACHINE`, `MACHINE_NOT_DELIVERED`, `MACHINE_LAID_UP`, `MACHINE_OUT_OF_SERVICE`; pass the fleet record into `machineCapabilityVerdict`; require a delivered, field-installed pivot for winterise/inspect.
- Acceptance: an owned, delivered header binds, is stamped on the combine and wears; winterising with no delivered pivot is refused with an enabling code. A catalog id with no fleet record is refused with cash and inventory unchanged; a properly installed pivot winterises once for 6,000 c.
- Priority: P0 - a 2,800,000 c header (or 63,000 c/month lease) can be used for free and every downstream wear/service check is skipped for it.

### K2. Order/operation math ignores the bound implement's real width, rate and load (H1 L2; 3 findings across 3 audits)
- Root cause: Work-order planning and power-unit fuel use catalog or legacy defaults instead of the bound implement row, so the machine the agent attached has no effect on passes, session hours or burn.
- Modules/files: `registry-work-order-lime.ts` (180-189, 251), `registry-work-orders.ts` (869-995, 950-995), `machinery-system.ts` (400-420, 775-794), `machinery.ts#machineFuelBurnL`.
- Representative findings: `lime-capable-spreader#LIME-WIDTH-CAPACITY` - lime order is planned at 6 m, not the 12.2 m spreader; `grain-header-20ft#GH-06` - Header load does not change combine fuel burn; `potato-planter-4row#PLANTER-01` - order rate is catalog ac/h; condition scales later
- Fix sketch: Pass `context?.catalog?.equipment` into `createOperationWorkOrder` and resolve the bound spreader as capacity implement; publish condition-scaled `areaRateAcH` in the order view; add a bounded header-load uplift keyed by the bound header row.
- Acceptance: a 40-acre lime order on a 12.2 m spreader plans the same passes/distance as `planOperation` at 12.2 and session hours/fuel match; a wider header raises L/h. A 75 hp tractor is still required and a kit-less spreader still refused; no header leaves the base rate.
- Priority: P1 - High, silently mis-prices every lime order (half width, over-long sessions) and makes implement choice cosmetic.

### K3. NAV/opening anchor is not tied to the disposal quote (M12; 12 findings across 11 audits)
- Root cause: Full-condition basis, opening-fleet stamps and structure bases are built from purchase price (sometimes the new price for a used unit) while NAV/sale applies wear, age and the 25% haircut, so the book value exceeds what the asset can realise; disable paths can also leave the asset in NAV.
- Modules/files: `machinery.ts#realisticResaleValueCents` (618-640, 1189-1213), `transaction-friction.ts#appraisalResaleCents`, `scoring.ts#structureNavBasisCents`, `structures.ts#structureSaleGrossCents`, `scenario.ts` (590-628), `protected-cultivation.ts` (270-282), `machinery.ts` used-basis stamp.
- Representative findings: `planter-16row#USED-BASIS` - a used planter books far less NAV than it costs; `grain-header-20ft#GH-04` - Opening NAV anchor exceeds the immediate sale quote; `greenhouse#G2-05` - Protected-structure NAV anchor exceeds the cash realisation; `roller#USED-BASIS` - used roller NAV is under half its price
- Fix sketch: Price used listings from `appraisalResaleCents` (or stamp the full-condition basis through `withRecomputedResale` at acquisition/opening); stamp a full-condition basis at structure build, or price NAV from the disposal basis; remove the structure entry in greenhouse disable.
- Acceptance: used purchase NAV is within a stated margin of the price paid and opening NAV equals the opening sale quote; storm damage lowers both NAV and sale. A used flip cannot mint NAV and a maintained header still values above a worn one.
- Priority: P1 - affects every used purchase and structure, ~2,000,000 c of NAV evaporates on a planter tick, and it distorts buy/sell decisions.

### K4. Cold exposure has no annual bound, only per-night cap and attenuation (M8 L4; 12 findings across 12 audits)
- Root cause: `applyMachineColdExposure` charges at most 8%/night but damps by `1/(1+0.25*count)` with a 0.1 floor and never caps charged nights per year, so a machine left out loses condition on every freezing night all winter.
- Modules/files: `machinery-system.ts#applyMachineColdExposure` (2667-2687), `machinery.ts` (1688-1705).
- Representative findings: `mulcher#COLD-EXPOSURE-CAP` - six-night annual cap absent; `planter-16row#COLD-EXPOSURE-CAP` - documented six-night annual cap is absent; `potato-harvester-2row#COLD-EXPOSURE-CAP` - six-night annual cap absent; `grain-truck-25t#T25-F05` - No hard six-exposure annual cap on cold exposure
- Fix sketch: Persist a charged-night count per `yearIndex`, gate on `count < 6` and reset at year rollover; or document attenuation as the intended bound.
- Acceptance: the 7th freezing night charges zero and the 6th still charges; a laid-up machine charges nothing and there is one charge per day.
- Priority: P1 - repeated in 12 audits; unbounded winter wear feeds service, auction-hours depreciation and the age proxy.

### K5. New machines are calibration-overdue from delivery (M3; 3 findings across 3 audits)
- Root cause: Acquisition stamps no calibration record unless a calibration kit is bought, and `calibrationOverdue` treats a missing record as overdue, so the first planting/spraying takes the full uncalibrated population error or 15% over-rate.
- Modules/files: `tools/registry/machinery.ts` (327-351, kitCalibrationDays/deliveredCalibrationDays), `calibration.ts#calibrationOverdue` (307-334), `crop-completion.ts` (905-950), `crop-operations.ts` (884-898).
- Representative findings: `planter-16row#NEW-CAL-DEBT` - a new planter is calibration-overdue from day 0; `planter-8row#PL-F01` - A new planter is calibration-overdue from day 0; `pull-type-sprayer-60ft#NEW-CAL-DEBT` - new and starting-fleet sprayers are overdue from day 0
- Fix sketch: Stamp a delivery calibration for planter/sprayer-capable machines in the acquisition handler (or treat a never-calibrated new machine as calibrated until the first interval lapses); optionally warn before the first pass.
- Acceptance: buy without kit, plant, no `PLANTER_UNCALIBRATED` and no seed error; first spray uses the labelled rate. After 365 days without recalibration the penalty returns.
- Priority: P1 - the default 6.5M c planter silently plants its first crop at 12% population error; the notice is non-blocking.

### K5b. Status/forecast and settlement read different authorities (M4; 4 findings across 3 audits)
- Root cause: Two code paths recompute the same quantity from different inputs (module constants vs persisted rows, live weather vs stored stand state, status formula vs settlement formula, forecast vs settlement), so displayed, alerted and settled values disagree.
- Modules/files: `machinery.ts#COMBINE_SETTING_WINDOWS`, `#combineRotorLossPct`, `harvest.ts#combineLossFromSettings`, `crop-completion-harvest.ts` (817-838), `observe-alerts.ts` (1515-1545), `greenhouse.ts#greenhouseDiseaseFactorForDay`, `greenhouse-climate.ts#greenhouseSettlementDiseaseFactor`, `crop-quality.ts#potatoFieldCureForecast`.
- Representative findings: `grain-header-20ft#GH-01` - Combine setting windows are a module constant; `grain-header-20ft#GH-02` - Header loss input is the day's weather, not a persisted stand condition; `greenhouse#G2-02` - Status disease factor differs from settlement; `potato-harvester-2row#HARV-03` - stone shapes the cure forecast but not the settled cure
- Fix sketch: Persist the quantity once (setting window on the combine/model row, lodging on the stand, stone on the cure record) and read the same row in status, alert and settlement; publish both factors labelled if they must differ.
- Acceptance: a wide-window combine at 21 mm concave is penalty-free and a stand lodged on day N is still priced on day N+2; a stony field's forecast and settled cure agree. A narrow-window combine pays the documented rotor loss and a stone-free field is unchanged.
- Priority: P1 - agents are shown one number and charged another; the belief-state mismatch hits harvest and greenhouse decisions.

### K6. Consumable capacity is claimed but never binds a pass (M2 L1; 3 findings across 3 audits)
- Root cause: Tank, hopper and seed-buffer capacities are catalog metadata or validation-only values; no state debits carrier/seed and no refill/pause step exists, so the advertised short-tank queueing loop cannot happen.
- Modules/files: `registry-work-order-lime.ts` (22, 99-101), `application-constraints.ts` (1252-1292), `sprayer-hygiene.ts` (69-277, manage_sprayer), `scheduler/index.ts` (1419-1448).
- Representative findings: `pull-type-sprayer-60ft#WATER-BUFFER-MISSING` - no chemical/water tank buffer or refill step; `lime-capable-spreader#LIME-HOPPER-CAP` - 400 kg hopper is metadata, not a per-pass cap; `planter-16row#SEED-BUFFER-CLAIM` - no 9 ac/h seed buffer exists
- Fix sketch: Add tank/hopper capacity to machine state, debit per pass, and queue with a named `refill` action; or remove the capacity claims and load counts. Document the real seed seam or add an explicit hopper model.
- Acceptance: an order above one hopper splits into priced refill passes and an empty hopper pauses with a refill code; a refill cannot exceed capacity. An order within one hopper completes in one pass consuming exactly its tonnes.
- Priority: P2 - no wrong settlement yet, but the UI/prompt promises a mechanic the engine does not run.

### K7. Haul costing is incomplete on the road path (M2; 2 findings across 1 audit)
- Root cause: `roadHaulBurnL` charges one-way distance per load and the elevator queue idle cost is computed and returned but never posted to the ledger outside `sell_spot`.
- Modules/files: `machinery-system.ts#roadHaulBurnL`, `logistics.ts` (haul_load, settle_elevator), `elevator.ts#queueIdleCostCents`, `markets-tool-sell-spot.ts` (the only posting path).
- Representative findings: `grain-truck-25t#T25-F01` - Road-haul fuel charges one-way distance per load; `grain-truck-25t#T25-F03` - Elevator queue idle cost is quoted but not posted on the haul path
- Fix sketch: Use a round-trip distance basis (2× km or persisted `returnDistanceKm`) keeping terrain uplift and load count; post the queue idle charge exactly once at settlement with a replay key from the work order, mirroring the spot-sale posting and keeping the deferral gate.
- Acceptance: one-load and two-load hauls show fuel proportional to loads and to a round trip; a queued load's cash matches the quoted idle cost and a retry is `ALREADY_SETTLED`. A zero-queue load posts nothing and the freight line is unchanged.
- Priority: P2 - biases hauling profitability upward and leaks a quoted cost, but the magnitude is bounded.

### K8. Haul load gate and freight pricing use inconsistent conversions (M1 L1; 2 findings across 1 audit)
- Root cause: Every weight conversion uses a 56 lb/bu default regardless of crop, and capacity is rounded up in `truckCapacityBu` while the gate floors, so a load can be refused yet priced.
- Modules/files: `crop-haul.ts#haulLoadGate`, `scheduler/index.ts#haulComplianceVerdict`, `registry-work-order-activation.ts` (axle check), `elevator.ts#truckCapacityBu`.
- Representative findings: `grain-truck-25t#T25-F02` - Payload, GVW and axle math use a 56 lb/bu default for every crop; `grain-truck-25t#T25-F07` - Truck capacity rounds up while the haul gate floors
- Fix sketch: Thread `crop-quality.ts#publishedTestWeightBandForCrop` into the gate and load count (default only when unpublished); use one shared floored capacity helper for gate and `truckLoadsForBushels`.
- Acceptance: a wheat load of N bu at 60 lb/bu is refused at a lower bushel count than the same corn load; 893 bu is refused and never counted as a legal load. An unknown crop falls back to 56 lb/bu without throwing; 892 bu is accepted and priced as one load.
- Priority: P2 - legal-limit and freight-accounting accuracy for heavy grain; no cash exploit.

### K9. Greenhouse control surface and structure seam are incomplete (M2 L1; 3 findings across 1 audit)
- Root cause: The greenhouse tool posts energy only (no irrigation, lighting or CO2 despite prompt/persona), a faulted heater still gets the protected frost buffer, and scouting/releases are cash-only with no owner hours or work order.
- Modules/files: `greenhouse.ts#greenhouseToolEntries`, `greenhouse-climate.ts#advanceGreenhouseNight` (390-497), `protected-cultivation.ts#frostBufferC`, `greenhouse-climate.ts#scoutGreenhouse`.
- Representative findings: `greenhouse#G2-03` - No water use, irrigation, lighting or CO2 control; `greenhouse#G2-06` - A heater fault does not freeze the crop; `greenhouse#G2-07` - Scouting and releases consume no owner hours or work order
- Fix sketch: Add irrigation/lighting/CO2 settings reading the persisted water system and posting their costs; when heat mode is faulted and inside falls below the crop frost threshold apply the frost/quality consequence and a freeze alert; charge bounded owner hours or bind a chore order for scouting.
- Acceptance: a -10 C night with a heater fault damages a tender transplant and a frozen water supply refuses irrigation with a specific code. A serviced heater keeps the crop, a climate-only action costs only energy and a status read consumes no hours.
- Priority: P2 - faithfulness gaps, but no cash or state corruption.

### K10. Tracked machine state has no consequence consumer (M2 L2; 4 findings across 4 audits)
- Root cause: Calibration debits, liner hours, coulter options and implement engine hours are persisted and paid for but never read by settlement, or feed the wrong clock, so the agent pays for state that does nothing.
- Modules/files: `calibration.ts#mulcherCalibrationLossPct` (160-166), `registry-livestock.ts` (linerHours), `tools/registry/machinery.ts` (linerHours status), `machinery.ts` (coulter option 1289-1296, `#applyMachineWear` 320-322).
- Representative findings: `mulcher#MULCHER-M-01` - residue-incorporation calibration debit has no settlement consumer; `milking-parlor#MK-F02` - Liner hours are tracked but never consumed; `planter-16row#NO-TILL-COULTER-DEAD` - the option has cost and weight but no no-till benefit; `grain-header-20ft#GH-07` - A header acquires engine hours from wear
- Fix sketch: Consume the mulch loss in `applyFieldOperationCompletion`, feed `linerHours` into the SCC/calibration predicate, consume the coulter in residue/seedbed establishment (or drop it from the catalog), and keep `engineHours` null for non-engine implements with a separate `workHours`.
- Acceptance: an overdue mulcher incorporates 5% less residue and high liner hours raise SCC; a fitted coulter improves no-till establishment. A calibrated mulcher takes no debit, fresh liners leave base SCC, header work hours rise while engine hours stay null.

### K11. Potato harvest path lacks contractor service and cwt-aware storage preflight (M2; 2 findings across 1 audit)
- Root cause: The contractor pool has no root/potato lifting service, and the full-store preflight computes bushels only, so cwt potato lots never trigger `BIN_FULL` re-queue even though `rootOccupancyCwt` exists.
- Modules/files: `contractor-capacity.ts#BASE_POOL_CREW_DAYS` (89-99), `crop-completion-harvest.ts` (448-500), `storage-logistics.ts#rootOccupancyCwt` (261).
- Representative findings: `potato-harvester-2row#HARV-01` - no potato-lift contractor service; `potato-harvester-2row#HARV-02` - full-store preflight is bushel-only and skips potato
- Fix sketch: Add a `potato_lift` (or generic `root_harvest`) service with pool, peak week and base rate; make the preflight unit-aware, including cwt root stores via `rootOccupancyCwt`/`rootStoreCapacity`, returning the same `nextStorage` enabling path.
- Acceptance: `crewPoolStatus` quotes a potato-lift rate and a booked custom lift settles only for performed acres; a full root store re-queues the lift with the stand intact. No other service's pool changes and a store with room accepts the lift.

### K12. Mechanical weeding never relieves herbicide-resistance state (M1; 1 finding across 1 audit)
- Root cause: Herbicide resistance is derived only from spray orders (`fieldMoaResistance`), while the mechanical pass persists its own `field.weedResistance`; skipping a spray avoids accrual but never relieves the existing record.
- Modules/files: `crop-operations.ts` (179-250, 1693), `agronomy.ts#fieldMoaResistance` (620).
- Representative findings: `mechanical-weeder#WEED-01` - cultivation does not move herbicide-resistance state
- Fix sketch: Apply a bounded rotation credit for mechanical passes inside the agronomy resistance read (or weed completion), or publish both records together and document mechanical control as resistance-neutral.
- Acceptance: a high-resistance field with two mechanical passes shows lower effective resistance and the next spray's efficacy reflects it; a spray-only sequence still accrues. A mechanical pass alone never upgrades a herbicide label.

### K13. Lime inventory is not reserved between orders (M1; 1 finding across 1 audit)
- Root cause: Booking checks on-hand tonnes but nothing reserves them, so completion consumes lots and throws when short, which the dispatcher classifies as a harness error.
- Modules/files: `registry-work-order-lime.ts` (106-116), `crop-operations.ts` (741-745).
- Representative findings: `lime-capable-spreader#LIME-INVENTORY-OVERSOLD` - lime is not reserved between orders
- Fix sketch: Reserve tonnes on the order/lot at booking (or re-check at dispatch) and pause with `INSUFFICIENT_INVENTORY` + `order_input` instead of throwing.
- Acceptance: two orders for the same tonnes leave the second queued with an actionable refusal while the first completes; cancelling the first releases tonnes to the second.

### K14. Observation lacks operational capacity and crew blocks (M2; 2 findings across 2 audits)
- Root cause: `buildObservation` does not publish effective planting rate or parlor crew/session state; the data exists in machine fields/status but not where the agent schedules from.
- Modules/files: `observe.ts#buildObservation`, `registry-livestock.ts` (parlorOperatorHoursToday, parlorSessionCows), `tools/registry/machinery.ts` (status).
- Representative findings: `milking-parlor#MK-F01` - No consolidated parlour-crew observation; `planter-8row#PL-F02` - Capacity absent from the observation
- Fix sketch: Add bounded blocks to `buildObservation`: a `parlor` block (stalls, cows this session, operator hours today, milkings/day, next allowed milking) and planter `acres_per_hour` plus condition-adjusted rate.
- Acceptance: a second milking in one session is visible with remaining stall/time and a condition-60 planter shows a lower effective rate than a 90 one. A herd with no parlor publishes no block and an unknown implement shows no guessed rate.

### K15. Two cold-wear authorities disagree on the multiplier (L12; 12 findings across 12 audits)
- Root cause: The brief/stage text says cold `wearFactor` 2 versus 0.5 warm, while `COLD_WEAR_MULTIPLIER` is 4; one authority is wrong but the code path itself is consistent.
- Modules/files: `machinery.ts#COLD_WEAR_MULTIPLIER` (206), `machinery-system.ts` (453-456).
- Representative findings: `lime-capable-spreader#COLD-WEAR-VALUE` - brief says cold wearFactor 2; source says 4; `mulcher#COLD-WEAR-VALUE` - brief says cold wearFactor 2; source says 4; `grain-truck-25t#T25-F04` - Cold-season wear multiplier is 4, not the prompt's 2
- Fix sketch: Owner decision - retune the constant to 2 and re-check the wear cap, or update the prompt/`lat.md` wording to 4.
- Acceptance: whichever is chosen, one authority states the multiplier; freezing wear is 8x warm at 4 (4x at 2) and warm stays 0.5.

### K16. Lay-up request branch is unreachable and drain dispatch keys on an id substring (L10; 10 findings across 10 audits)
- Root cause: `const automatic = true` in `applyMachineLayUp` makes the `layUpRequested`/`NOT_REQUESTED` branch dead, and sprayer drainage tests `equipmentId.includes('sprayer')`; `crustingStandFactor` is a deprecated alias.
- Modules/files: `machinery-system.ts#applyMachineLayUp` (2477), `machinery-system.ts` (2523, 2559), `timing-curves.ts` (227-228).
- Representative findings: `grain-truck-25t#T25-F06` - `applyMachineLayUp`'s request branch is unreachable; `pull-type-sprayer-60ft#DRAIN-ID` - sprayer lay-up keys on an id substring; `roller#ROLLER-R-02` - `crustingStandFactor` is a deprecated alias
- Fix sketch: Make `automatic` a real ruleset/state predicate or delete the dead branch and notice; resolve `catalog.kind === 'sprayer'`; retire the alias or mark it observation-only.
- Acceptance: with automatic lay-up off, requested units lay up and others get the notice; a renamed sprayer still drains and a non-sprayer with "sprayer" in its id is not treated as one. Default behaviour unchanged.

### K17. Prompt/audit documentation drifts from source (L4; 4 findings across 3 audits)
- Root cause: The audit briefs name the wrong tool or imply unconditional behaviour: `repairStructureToolEntries` is structure-only, `binEntryAllowed` is an entry-safety gate not intake, machine grounding is conflated with field trafficability, and overlap waste is RTK-gated as well as calibration-gated.
- Modules/files: `machinery-repair.ts#repairStructureToolEntries` (646-657), `drying.ts#binEntryAllowed` (1865), `machinery.ts` (`machineGrounded`, `GROUNDED_CONDITION` 689, 758), `machinery-system.ts` (1286-1293).
- Representative findings: `grain-header-20ft#GH-05` - `repairStructureToolEntries` is structure-only (prompt drift); `grain-header-20ft#GH-08` - Prompt misstates `binEntryAllowed` as a lot-intake gate; `planter-16row#GROUNDED-CONFLATION` - machine condition is not field trafficability; `pull-type-sprayer-60ft#RTK-OVERLAP` - overlap waste depends on RTK, not only calibration
- Fix sketch: Documentation only - correct prompt and `lat.md`; no engine change. For RTK, decide whether the brief or the code is authoritative.

## Cross-cutting root causes
- Value-basis mismatch: the same basis/haircut disagreement underlies K3 across machines and structures (11 audits) - fix once in `appraisalResaleCents`/basis stamping.
- Winter wear: K4 and K15 are both cold-exposure defects repeated verbatim across 12 audits each; fixing `applyMachineColdExposure` and settling `COLD_WEAR_MULTIPLIER` once closes 24 report findings.
- Catalog-vs-fleet authority: K1 and K2 (and K8's conversion defaults) all read catalog literals where a bound, owned machine row should govern.
- Dead or unconsumed machinery state: K16 and K10 are the same "field is written, nothing reads it" pattern in `machinery-system.ts`/`machinery.ts`.

## Backlog overlap hints
- NAV/resale: likely overlaps CORE_BACKLOG B002, B005, B020, B313 - NAV basis versus resale, storm damage and sale gates.
- Width/rate/load: B008, B338, B341, B359, B370 - working width, tractor requirement and operations come from the catalog.
- Hauling: B310, B311, B312 - axle/GVW compliance, elevator queues, distance-based fuel and default payload weight.
- Calibration: B339, B342, B331 - calibration kinds/intervals engine-owned; vacuum/liner calibration only if consumed.
- Authority divergence: B388, B389, B390, B412 - header settings/lodging and the greenhouse cold-night degree-hour term.
- Potato harvest: B383, B384 - potato-lift contractor availability and root-store preflight.
- Weed resistance: B372 - whether herbicide-resistance state is persisted.
- Greenhouse: B413 - energy/water rules and protected-structure damage.

## Context notes
- Path prefix: all audit names above live under `prompt_results/entity-readiness/equipment/`; finding ids are exact as reported.
- Richest audits: lime-capable-spreader, planter-16row, potato-harvester-2row and grain-header-20ft carry stage verdict tables plus source line citations; greenhouse and milking-parlor are the thinnest.
- All 83 findings in this chunk are source-verified by their authors ("every finding cites current source"); none are un-re-probed runtime claims. "Profit/repeatability" is marked Not verifiable in nearly every stage table - a runtime claim that was not re-probed, needs owner decision.
- Marked resolved since prompt caveats: roller ROLLER-R-01 (second purchase now `DUPLICATE_EQUIPMENT`) and ROLL-NO-CALIBRATION (`calibrationKindsForMachine` returns `[]`).
- Audit inconsistencies: roller's stage table has 13 stages while most others have 12; planter-16row omits the lay-up finding other implements share; T25-F04 and the COLD-WEAR-VALUE low findings all say "brief says 2", but only the constant-vs-doc decision can settle it.
- No Critical and no Info-level findings in this chunk. The two Highs are K1 (ownership bypass) and K2 (lime width) and deserve first attention.
