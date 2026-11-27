# Findings and fixes — `flower_cutter`

## FC-01 — High — `cut_flowers` is not a schedulable work-order operation or specialty

- **Finding:** `src/farmbench/catalog/equipment.ts:29` publishes `cut_flowers` in `EQUIPMENT_OPERATIONS`, but `src/farmbench/engine/scheduler/work-orders.ts:16-45` (`WORK_ORDER_OPERATIONS`) has no `cut_flowers`/`cut_stems`, and `src/farmbench/engine/scheduler/index.ts:234-254` (`SPECIALTY_FOR_OPERATION`) has no flower mapping. The advertised operation cannot be created by `start_work_order`; live flower cuts must be phrased as `harvest` orders with a flower-scoped implement. This is a materially misleading advertised capability even though the actual cut does settle.
- **Fix (exact symbols):** add `cut_flowers` to `WORK_ORDER_OPERATIONS` (`scheduler/work-orders.ts:16-45`), map it to `machine_operator` in `SPECIALTY_FOR_OPERATION` (`scheduler/index.ts:234-254`), add a `cut_flowers_structure` effect branch in `createOperationWorkOrder` (`tools/registry-work-orders.ts:289-350`) and route completion through the flower branch of `crop-completion.ts#applyCropWorkOrderCompletion`; or, if `harvest` is the intended authority, remove `cut_flowers` from `EQUIPMENT_OPERATIONS` and update the prompt/design docs.
- **Positive regression:** a `cut_flowers` work order activates with the cutter and books a graded bunch lot.
- **Negative regression:** the same order bound to a combine is refused with `IMPLEMENT_INCOMPATIBLE` and no grade/cash mutation.

## FC-02 — Medium — prompt premise stale: catalog entry exists; names and rates differ

- **Finding:** prompt asserts "the current source has no `flower_cutter` entry" and asks for Critical/High absence findings. Current source has exactly one entry at `catalog/data/equipment.json:740-766`: name "Flower cutting bar and bunching wagon", `capabilities: ["harvest","cut_flowers"]`, no `cut_stems`, `acres_per_hour: 2.5`, no `stemCutRate` symbol anywhere in `src/`. The exit-crop scope, 7-day lead and 850000/450000/19000 triplet **do** match the prompt. Do not assert the absence finding.
- **Fix:** update the prompt/design docs to the actual display name, capability list and rate literals; if `cut_stems`/`stemCutRate` are intended, add them as published catalog/engine literals with a live caller.
- **Positive regression:** docs/prompt and catalog agree on name, operations and rate; **negative:** an unknown operation id is rejected at catalog validation.

## FC-03 — Medium — crew/per-cut labour implemented as booked custom crew, not worker skill/wage

- **Finding:** `scheduler/capacity.ts#HAND_HARVEST_LABOUR` publishes 4 crew / 12 h/ac / 48,000¢ (cut flowers) and 3 / 8 / 32,000¢ (ornamental sunflower); `tools/registry-work-order-harvest.ts#handHarvestCrewCovers` (`:48-61,485-510`) queues the order when no `manage_harvest` crew window covers the day. No `stemCutRate`, `workerSkillFactor`, `fatigueGainForHours` or per-cut `settleWorkerPay` path was found for flower cutting.
- **Fix:** either add per-cut worker-hour postings through `engine/labor.ts#updateWorkerDay`/`#settleWorkerPay` keyed by the flower cut work order, or document booked custom crew as the single authority and update the prompt's crew-binding requirement.
- **Positive regression:** a booked 4-picker window posts the published crew cost and lets the cut settle; **negative:** no crew → `QUEUED` with no grade/cash mutation.

## FC-04 — Medium — no flower-specific cut-height/blade calibration

- **Finding:** `calibration.ts#CALIBRATION_KINDS` (`:45-58`) has `mower` at a generic 365-day interval (`:82-97`) but no flower-cutter cut-height or blade-tolerance kind; `configure_machine` has no such argument; status exposes only `calibrationDays`.
- **Fix:** add a `flower_cutter` calibration kind with a published blade/cut-height tolerance and a state-derived grade consequence before acreage is cut (`calibration.ts`, `machinery-system.ts#applyCalibrationConsequences`, `registry/machinery.ts` status row).
- **Positive regression:** a due cut-height calibration shifts the derived grade factor once; **negative:** absence of a calibration seam produces no invented effect.

## FC-05 — Low — no on-board fuel tank; diesel belongs to the tractor

- **Finding:** prompt expects refuel of the cutter. Catalog row has `fuel_l_per_hour: null` and `fuel_capacity_l: null` (`equipment.json:751,765`); `machinery-system.ts#fuelCapacityFor` (`:668-674`) returns null and `#workOrderFuelBurnL` (`:718-725`) returns 0 for a tankless implement. Fuel is debited against the bound tractor, which is a documented boundary (`lat.md/machinery-labor.md:21-23`).
- **Fix:** document the tractor-as-power-unit fuel authority in the prompt/tool description; no engine change needed unless an on-board tank is a product decision.
- **Positive regression:** a dry tractor queues refuel and the cut does not complete for free; **negative:** the cutter itself never mints a fuel debit.

## Economic evidence gap (no ID)

No seed-1 cutter driver/lens or published per-entity margin; `README.md:3-5` limits the scripted artifact to reproducibility evidence. Fix: add an entity lens in `runner/lifecycle-drivers.ts` / `runner/scenario-library.ts`. Positive: recomputed positive margin with persistent cut counters/grade; negative: caller price/grade overrides cannot change it.

## Verified present (no finding)

Exact crop scope and no-combine fallback (`machine-capability.ts:652-694`, `application-constraints.ts:1300-1306`), flower quality/cut lifecycle (`flower-contract.ts`, `flower-quality.ts`, `crop-completion.ts`), storage/cooler gate, wear/service/breakdown/repair/lay-up/cold-start, resale/auction/lien/NAV, balanced ledger and invariant guards — exact symbols in `verification.md`.
