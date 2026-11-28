# Findings and fixes — `flower_cutter`
Severity: Critical = core-loop blocker/state corruption/money mint; High = advertised capability dead or materially misleading; Medium = partial mechanic/hidden state/material friction; Low = localized schema/doc drift.
## Open findings
### FC-01 — High — `cut_flowers` is not a schedulable work-order operation or specialty

- **Finding:** `catalog/equipment.ts:29` publishes `cut_flowers`, but `scheduler/work-orders.ts#WORK_ORDER_OPERATIONS:16-45` has no `cut_flowers`/`cut_stems` and `scheduler/index.ts#SPECIALTY_FOR_OPERATION:234` has no flower mapping. The advertised operation cannot be created by `start_work_order`; live cuts are phrased as `harvest` orders with a flower-scoped implement. Materially misleading advertised capability. **source-verified.**
- **Fix (exact symbols):** Add `cut_flowers` to `WORK_ORDER_OPERATIONS` (`scheduler/work-orders.ts`), map it to a qualifying crew specialty in `SPECIALTY_FOR_OPERATION` (`scheduler/index.ts`), add a `cut_flowers` completion branch in `tools/registry-work-orders.ts` routed to the flower branch of `crop-completion.ts#applyCropWorkOrderCompletion`; or, if `harvest` is authoritative, remove `cut_flowers` from `EQUIPMENT_OPERATIONS` and update the prompt/docs.
- **Positive regression:** A `cut_flowers` work order activates with the cutter and books a graded bunch lot.
- **Negative regression:** The same order bound to a combine is refused with `IMPLEMENT_INCOMPATIBLE` and no grade/cash mutation.
### FC-02 — Medium — Prompt premise stale: catalog entry exists; names and rates differ

- **Finding:** The prompt asserts "the current source has no `flower_cutter` entry" and asks for Critical/High absence findings. Current source has exactly one entry (`equipment.json:741-766`) named "Flower cutting bar and bunching wagon", capabilities `["harvest","cut_flowers"]`, 2.5 ac/h; there is no `cut_stems` or `stemCutRate`. The `[cut_flowers, sunflower_flowers]` scope, 7-day lead and 850000/450000/19000 triplet do match. Do not assert the absence finding. **source-verified.**
- **Fix (exact symbols):** Update the prompt/design docs to the actual display name, capability list and rate literals; if `cut_stems`/`stemCutRate` are intended, add them as published catalog/engine literals with live callers.
- **Positive regression:** Docs/prompt and catalog agree on name, operations and rate.
- **Negative regression:** An unknown operation id is rejected at catalog validation.
### FC-03 — Medium — Crew/per-cut labour is booked custom crew, not worker-skill wage

- **Finding:** `scheduler/capacity.ts#HAND_HARVEST_LABOUR` publishes 4 crew / 12 h/ac / 48,000¢ (cut_flowers) and 3 / 8 / 32,000¢ (sunflower_flowers), and `registry-work-order-harvest.ts#handHarvestCrewCovers` queues when no `manage_harvest` crew window exists. No `stemCutRate`, `workerSkillFactor`, `fatigueGainForHours` or per-cut `settleWorkerPay` path exists for flower cutting. The crew cost and hours are real, so this is a model/design mismatch, not an entirely dead seam. **source-verified.**
- **Fix (exact symbols):** Either add per-cut worker-hour postings through `engine/labor.ts#updateWorkerDay`/`#settleWorkerPay` keyed by the flower cut work order, or document booked custom crew as the single authority and update the prompt crew-binding requirement.
- **Positive regression:** A booked 4-picker window posts the published crew cost and lets the cut settle.
- **Negative regression:** No crew → `QUEUED` with no grade/cash mutation.
### FC-04 — Medium — No flower-specific cut-height/blade calibration with a live grade consequence

- **Finding:** `calibration.ts#CALIBRATION_KINDS:45-58` has a generic `mower` kind at 365 days and `mowerCutQualityLossPct`, but `machinery-system.ts#applyCalibrationConsequences:1118` fires the cut-quality consequence only for `order.operation === "mow_forage"`. A flower cut has no state-derived grade consequence from calibration. **source-verified.**
- **Fix (exact symbols):** Add a `flower_cutter` calibration kind (or extend the mower branch to the flower-cut operation) with a published blade/cut-height tolerance and a state-derived grade consequence in `applyCalibrationConsequences`, disclosed in `buildObservation` before acreage is cut.
- **Positive regression:** A due cut-height calibration shifts the derived bunch grade factor once.
- **Negative regression:** Absence of the seam produces no invented grade effect.
### FC-05 — Low — No on-board fuel tank; diesel belongs to the tractor

- **Finding:** The prompt expects refuel of the cutter. Catalog `fuel_l_per_hour` and `fuel_capacity_l` are null (`equipment.json:751,765`); `machinery-system.ts#fuelCapacityFor` returns null and `#workOrderFuelBurnL` returns 0 for a tankless implement. Fuel is charged against the bound tractor, a documented boundary. **source-verified.**
- **Fix (exact symbols):** Document the tractor-as-power-unit fuel authority in the prompt/tool description; no engine change unless an on-board tank is a product decision.
- **Positive regression:** A dry tractor queues refuel and the cut does not complete for free.
- **Negative regression:** The cutter itself never mints a fuel debit.
### FC-06 — Medium — Entity economics not evidenced

- **Finding:** No seed-1 cutter driver or published per-entity premium/grade margin; `README.md:3-5` limits the scripted artifact to reproducibility evidence. **source-verified / committed-artifact.**
- **Fix (exact symbols):** Add an entity lens in `runner/lifecycle-drivers.ts` / `runner/scenario-library.ts` publishing recomputed cutter cash and two-year cut/grade continuity.
- **Positive regression:** Recomputed positive margin with persistent cut counters and grade.
- **Negative regression:** Caller price/grade overrides cannot change it.

## Now-fixed / resolved items (verified against current source)

- **Prompt "Critical absence" premise — resolved/stale:** `catalog/data/equipment.json:741-766` contains a single `flower_cutter` entry with exact `[cut_flowers, sunflower_flowers]` scope; no Critical absence finding is warranted. **source-verified.**
- **No-combine fallback and crop-scope gate — verified present, not a gap:** `engine/scheduler/machine-capability.ts:652-695` refuses a grain header and requires a flower-scoped bound cutter; mirrored in `engine/application-constraints.ts` and the catalog `crop_scope`. **source-verified.**
- **Flower enterprise lifecycle — verified present, not a gap:** two repeat-cut flower crops, bunch inventory, grading, cold-holding decay and florist/cull/oil channels are implemented (`flower-contract.ts`, `flower-quality.ts`, `crop-completion.ts`), per `CHANGELOG.md` and current source. **source-verified / committed-artifact.**

## Verified present (no finding)

Acquisition/lease and lead-time guard, trafficability/weather gates, wear/service/breakdown, repair bands and tool paths, lay-up/cold start, crop cut booking, resale/auction/lien/NAV, balanced ledger and invariants — exact symbols in `verification.md`.
