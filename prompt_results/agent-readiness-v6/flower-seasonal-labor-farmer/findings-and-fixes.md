# 98 Findings and fixes (ranked)

Runtime not re-probed; claims **source-verified** unless labelled otherwise.

## SL-08 — High — `flower_cutter` specialty is never required for a flower harvest

- Evidence: orders created as operation `harvest` (`src/farmbench/tools/registry-work-order-harvest.ts:545-550`); specialty map requires `machine_operator` for `harvest` (`src/farmbench/engine/scheduler/index.ts:253`); `cut_flowers → flower_cutter` (:263) maps an operation no creator emits (`scheduler/work-orders.ts:52` is the only other reference).
- Exact fix: in `createHarvestWorkOrder`, pass operation `isFlowerCropId(stand.cropId) ? 'cut_flowers' : 'harvest'` through `createOperationWorkOrder`; or derive required specialty from `effectData.cropId` inside `operatorQualifiedForOperation`.
- Proposed + regression: flower harvest binds only a `flower_cutter`-seam hand (or owner); a `machine_operator`-only hand is refused at activation with the specialty enabling tool.
- Proposed − regression: corn harvest still binds a `machine_operator`; owner-operated flower harvest still works.

## SL-07 — High — skill/performance/fatigue do not affect flower cut settlement

- Evidence: flower branch returns before `workerSkillFactor` is applied (`src/farmbench/engine/crop-completion-harvest.ts:399-407` vs :1255); flower value factor = grade × `bookedHoursFactor(acre-hours)` (`src/farmbench/engine/crop-completion.ts:1485-1490`).
- Exact fix: in `applyFlowerHarvestCompletion`, multiply `valueCentsPerUnit` by `workerSkillFactor(state, order.operatorId)` (already exported from `workforce.ts:1121`), and/or divide booked hours by the same factor before `flowerCutHoursValueFactor`.
- Proposed + regression: same stand cut by a rested high-skill hand vs a fatigued low-skill hand yields different lot `valueCentsPerUnit` in the predicted direction.
- Proposed − regression: owner cut (no seam) settles at neutral factor 1, unchanged from today.

## SL-10 — High — custom-crew gate is booking-time-only, bypassable, and double-charges

- Evidence: `handHarvestCrewCovers` has exactly one caller (booking, `registry-work-order-harvest.ts:51-64,555-575`); activation/scheduler contain no crew re-check (grep-verified absence). `bookCustomCrew` charges `max(45,000×days, 48,000×acres)` (`harvest-logistics.ts:150-157`); completion charges the same acre labour again (`crop-completion.ts:1545-1580`).
- Exact fix: (1) re-check crew coverage in `activateOperationWorkOrder`/`bindRunnableCropWorkOrder` for `harvest_crop` flower orders, counting employed `flower_cutter` hands toward `crewSize`; (2) credit the crew booking against the completion labour posting (single writer: skip the cash fallback when a covering crew booking exists for that crop/day).
- Proposed + regression: queued flower harvest without crew/cover stays queued at activation; with a covering booking it activates and total labour cash-out equals one acre charge, not two.
- Proposed − regression: pumpkin hand-harvest crew behaviour (existing tests) unchanged; glyph of `SLOT_FULL` overlaps still refused.

## SL-09 — Medium (SL-05 still open, half) — no standing cutting duty; no crew-linked delivery miss

- Evidence: `flower_cut` ∉ `CARE_TASKS` (`care.ts:22-42,172-174`); roster tool and `setStandingDuty` reject it (`registry/workforce.ts:100-102`; `workforce.ts:308-310`); dead map entries at `workforce.ts:101,122`. Slot reservations are intent-only with walk-in settlement (`markets-specialty.ts:901+,1755-1759`); `settleFloristDemand` takes no crew/commitment input (`flower-enterprise.ts:255+`).
- Exact fix: add `flower_cut` to `CARE_TASKS` + `CARE_TASK_SPECS` (hours from `FLOWER_CUT_HOURS_PER_ACRE`) so `setStandingDuty`/`advanceStandingDuties` can roster cutters; in `settleFloristDemand`, accept an optional reserved-slot reference and post the priced shortfall (standing + penalty) when reserved bunches exceed cut inventory.
- Proposed + regression: roster a flower_cutter crew → Night duty completions appear; reserve 100 bunches, cut 0 → shortfall posting + standing hit at settlement.
- Proposed − regression: livestock care duties unchanged; unreserved walk-in florist settlement still works.

## SL-11 — Medium — caller-supplied `seasonPhase` forges peak hiring terms

- Evidence: `hire_worker` uses caller `seasonPhase` for pool, skill ceiling, surge and cost (`registry/labor.ts:360-362,375-396,574-585`) while echoing it as ignored (:646-650).
- Exact fix: set `seasonPhase = clockDerivedSeasonPhase` unconditionally; move caller value to `ignoredArgs` only (or reject when it differs).
- Proposed + regression: in a peak week, `seasonPhase:'spring'` no longer lowers `hiringCostCents` or enlarges the pool; echo shows it ignored.
- Proposed − regression: off-peak hiring cost/pool unchanged.

## SL-12 — Medium — cut-labour once-key and PPE gate are crew-blind

- Evidence: key `cropId:yearIndex:cut` (`labor.ts:205-240`) — second field's same cut reuses the first posting; hours capped 24 regardless of acres/crew (:188-192); PPE needs ≥1 pair total (`labour-compliance.ts:202-208`); completion ignores the PPE/shift-cap refusal and cash-charges instead (`crop-completion.ts:1559-1580`).
- Exact fix: include field/order in `flowerCutPostingKey`; require `usablePPEQuantity >= employedCrewSize` and queue the order (like the cooler gate, `crop-completion.ts:1400-1432`) on PPE/shift-cap failure instead of cash-fallback settling.
- Proposed + regression: two fields, same crop/cut → two postings, two operators fatigued/paid; cut with 0 glove pairs queues with `buy_ppe` enabling tool, stand intact.
- Proposed − regression: single-field cut with gloves settles exactly as today.

## SL-14 — Medium — two writers may charge the same cut hours (multiplicity not runtime-probed)

- Evidence (structural): per-tick accrual credits stem-rate hours to active flower harvest operators (`labor-system.ts:898-912` → pay accrual below), and completion posts wage-payable for the same acre hours (`labor.ts:267-287`). Whether both land in one phase sequence was not executed.
- Exact fix: make `postFlowerCutLabour` the single payer for flower cuts — exclude flower `harvest_crop` orders from the per-tick `flowerCutBookedHours` substitution (keep `HOURS_PER_ORDER_PHASE_TICK` fatigue-only, zero pay), or stamp hours already accrued and post only the delta.
- Proposed + regression: one completed cut ⇒ operator `payAccruedCents` increases by exactly one cut's wage; fatigue increases by one cut's hours.
- Proposed − regression: non-flower orders keep today's per-tick accrual.

## SL-13 — Low — `seasonalCrewDemand` is a dead helper

- Evidence: defined `labour-management.ts:105-111`; grep finds no production caller (tests only).
- Exact fix: wire into `get_hire_market`/`get_action_capacity` demand readout, or delete the export.
- Proposed + regression: orientation shows peak demand 1.25× in planting/harvest phases.
- Proposed − regression: hire-market pool sizes unchanged.
