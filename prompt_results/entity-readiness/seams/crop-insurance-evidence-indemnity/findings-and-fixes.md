# Findings and fixes

Re-derived from the current tree on 2026-12-29 for `prompts/plan-prompt/seams-08-crop-insurance-evidence-indemnity.md`.

Method: static source verification only (evidence class `source-verified`). No fixed-seed dispatcher probe was run; runtime behaviour is not re-probed. Findings are ranked Critical, High, Medium, Low.

## Resolved (do not re-report)

- **CIE-01 / CIE-02 — resolved.** Evidence is derived from filed state (`claimDocumentsFiledForCrop`, `src/farmbench/engine/insurance-engine.ts:1107`); `report_crop_loss` refuses `MISSING_DOCUMENT` instead of accepting caller `documentsComplete` (`src/farmbench/tools/registry/insurance.ts:748-767`); `assertInsuranceState` enforces `settledCents > 0 ⇒ claimDocumentsComplete && claimNoticeMet && claimYearIndex === settledYear` (`src/farmbench/engine/state/invariants-insurance.ts:113-119`).
- **CIE-03 — resolved.** Indemnity is computed from the persisted policy via `indemnityCentsFromPolicy` (`src/farmbench/engine/insurance-engine.ts:376`) and called from `insuranceSettlementNight` (`src/farmbench/engine/finance/insurance-night.ts:353`).
- **One day-365 indemnity — resolved.** `insuranceSettlementNight` stamps `settledYear`/`settledCents` and skips already-settled policies; `settledCropYears` guards duplicate crop-year policies.

---

## CIE-04 — Critical — Zoned planting/harvest bypass the prevented-planting encumbrance, allowing PP + crop-loss double payment

- **Where:** `src/farmbench/tools/registry-work-order-planting.ts#createZonedPlantingWorkOrder` (no call to `preventedPlantingEncumbranceAcresForCrop`; the only gate sits in the non-zoned path at line 737); `src/farmbench/tools/registry-work-order-harvest.ts:201-221` (the zoned-harvest dispatch returns before the gate); `src/farmbench/engine/insurance-engine.ts#preventedPlantingAcresBlock` (reads only field-level `cropStand`); `src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight` (uses full `policy.insuredAcres` as the indemnity base and fraud comparison).
- **Evidence (`source-verified`):** Every opening field carries a two-strip zone layout (`buildStartingState` → `attachRealismZonesToField`), so `plant_field`/`harvest_field` take the zoned branches. The prevented-planting encumbrance marker is written at filing (`pp_claimed:<crop>:<year>`) but is only checked on the non-zoned paths. Consequence: file `claim_prevented_planting` (settles on run day `finalPlantingRunDay + 1`), then plant and harvest the same zoned field, and at day 365 `indemnityCentsFromPolicy` pays the shortfall over the same `policy.insuredAcres`; the fraud test does not fire because `insuredAcres ≈ plantedAcres`.
- **Arithmetic illustration (corn: APH 205, coverage 0.8, projected 462¢/bu, harvest 475¢/bu, 40 ac):** PP = `round(205×0.8×462)=75,768¢/ac × 0.55 × 40 = 1,666,880¢` ($16,669). Zero-yield crop indemnity = `164×475×40 = 3,116,000¢` ($31,160). Total $47,829 on the same 40 acre-years.
- **Fix:** close the gate at the shared choke, not per branch: in `createPlantingWorkOrder` and `createZonedPlantingWorkOrder` (and the zoned/per-zone harvest dispatcher) require `preventedPlantingEncumbranceAcresForCrop(state, cropId, state.clock.yearIndex) === 0`, ideally by putting the check in the one operation-creating choke for field work orders. Also record a shared claim identity and make the crop indemnity base/fraud test use `policy.insuredAcres - preventedPlantingEncumbranceAcresForCrop(state, cropId, yearIndex)` (or withhold crop settlement when a PP indemnity was paid for that crop-year).
- **Regression — positive:** with a zoned field and a paid PP indemnity for corn this crop-year, `plant_field` on that field returns `PRECONDITION_FAILED` and creates no work order; a subsequent `harvest_field` (if a prior stand exists) returns `PRECONDITION_FAILED`.
- **Regression — negative:** with no PP claim on a zoned field, `plant_field` and `harvest_field` succeed and produce the same yield/ledger as before the change.

## CIE-05 — High — `settleDuePreventedPlanting` skips the coverage-void and policy-status gates

- **Where:** `src/farmbench/engine/insurance-engine.ts#settleDuePreventedPlanting` (lines 682-855). It never calls `coverageVoidForFilings`, `cropPolicyCoversDay`, and never checks `policy.status`/`policy.settledYear`.
- **Evidence (`source-verified`):** `insuranceSettlementNight` denies crop indemnity when `coverageVoidForFilings(applications, yearIndex).voided` (`insurance-night.ts:362-391`). The PP sweep runs later in the same Night (`finance-system.ts:181` → `settlementSweepsNight` → `lending-night.ts:160` → `settleDuePreventedPlanting`) and pays the scheduled item regardless. A coverage-void state is reachable through a late `file_report report_type=insurance_sales_closing` (latest-day compliance marker above the day-15 sales-closing deadline) even when enrollment was timely.
- **Fix:** inside the settlement loop, after resolving `policy`, drop the item with a notice (remove from `scheduled`, no ledger entry) when: `coverageVoidForFilings(...)` is voided, `policy === undefined`, `policy.status === 'cancelled'`, `!cropPolicyCoversDay(policy, clock.yearIndex, clock.day)`, or `policy.settledYear === clock.yearIndex`. Suggested notice code `PREVENTED_PLANTING_COVERAGE_VOID`.
- **Regression — positive:** with a late compliance filing that makes `coverageVoidForFilings(...).voided === true`, a due PP item must settle nothing, leave the ledger unchanged, and emit the denial notice.
- **Regression — negative:** with timely filings and an active policy, a due PP item still posts `cash`/`other_income` and `PREVENTED_PLANTING_PAID` exactly as today.

## CIE-06 — Medium — `preventedPlantingAcresBlock` ignores `yearIndex` and zone-level crop stands

- **Where:** `src/farmbench/engine/insurance-engine.ts#preventedPlantingAcresBlock` (line 656). The `yearIndex` parameter is unused; the loop reads `field.cropStand` only.
- **Evidence (`source-verified`):**
  - Consequence A (false block): a prior-year crop stand on any field with the same `cropId` returns `CROP_PLANTED`, so a new-year prevented-planting claim is refused even though the current year is unplanted.
  - Consequence B (missed block): a zoned field's stand lives in `field.zones[].cropStand`, so a planted zoned field passes the block and a PP claim can be filed over standing crop.
- **Fix:** count a stand only when `field.cropStand.plantingYear === yearIndex`, and include zone-level stands whose `plantingYear === yearIndex` (sum `zone.acres`), matching `indemnityCentsFromPolicy`'s year scoping.
- **Regression — positive:** with only a prior-year corn stand (plantingYear = yearIndex-1), `claim_prevented_planting` for corn this year is not blocked as `CROP_PLANTED`.
- **Regression — negative:** with a current-year zone-level corn stand, `claim_prevented_planting` returns `INVALID_ACRES`/`CROP_PLANTED` and schedules nothing.

## CIE-07 — Low — `report_crop_loss` `MISSING_DOCUMENT` reply does not name the enabling tool

- **Where:** `src/farmbench/tools/registry/insurance.ts:757-767`.
- **Evidence (`source-verified`):** the reply returns only `{ policyId, reason, ignoredArgs }`. Unlike other tools in the registry, it has no `enablingTool` (e.g. `file_acreage_report` or `close_program_documents`) and no `missing` breakdown, so the agent cannot follow the notice directly.
- **Fix:** add `enablingTool: 'close_program_documents'` and a state-derived `missing: ['acreage_report' | 'proof_of_loss:<crop>']` list, or `enablingTool: 'file_acreage_report'` when the acreage report is the missing piece.
- **Regression — positive:** calling `report_crop_loss` with no acreage report/proof of loss returns `MISSING_DOCUMENT` including the missing item and the next tool.
- **Regression — negative:** after the required documents are filed, the same call succeeds with no `MISSING_DOCUMENT`.

## CIE-08 — Low — `get_insurance_status` does not publish claim readiness or the recovery tool

- **Where:** `src/farmbench/tools/registry/observe.ts#get_insurance_status` (line 1263).
- **Evidence (`source-verified`):** the readout maps each crop policy to its persisted fields plus `holdActive`/`holdCleared`, but never computes `cropClaimReadiness(policy, state.clock.yearIndex, state.clock.day, claimDocumentsFiledForCrop(...))`. After a day-365 `INSURANCE_CLAIM_BLOCKED` notice the agent cannot read the current readiness reason or the single next enabling tool from the status surface.
- **Fix:** add `readiness: cropClaimReadiness(...)` and a `nextEnablingTool` (e.g. `report_crop_loss`, `close_program_documents`, `file_acreage_report`, `enroll_insurance`, `appeal_insurance_denial`) per crop policy, plus the latest `INSURANCE_CLAIM_BLOCKED` reason.
- **Regression — positive:** a policy with a reported loss inside the adjuster hold reports `readiness.reason === 'adjuster_hold'` and `nextEnablingTool` of `advance_one_day`/`get_notification`; a policy missing documents reports `missing_documents` and `close_program_documents`.
- **Regression — negative:** a fully ready policy reports `ready: true` and no next-enabling recommendation.

---

## Implementation status (2027-01-02)

All five findings are implemented in the working tree and verified by targeted tests.

### CIE-04 — Critical — Implemented and verified

- **Files / symbols changed:**
  - `src/farmbench/tools/registry-work-order-planting.ts` — `createZonedPlantingWorkOrder` now calls `preventedPlantingEncumbranceAcresForCrop(state, crop.id, state.clock.yearIndex, fieldId)` and returns `PRECONDITION_FAILED` (same payload shape as the non-zoned path) before any work order is created.
  - `src/farmbench/tools/registry-work-order-harvest.ts` — `createZonedHarvestWorkOrder` re-checks each in-scope zone's `cropStand.cropId` against `preventedPlantingEncumbranceAcresForCrop(...)` and returns `PRECONDITION_FAILED` before booking.
  - `src/farmbench/engine/insurance-engine.ts` — `indemnityCentsFromPolicy` subtracts `preventedPlantingEncumbranceAcresForCrop(state, cropId, yearIndex)` from `policy.insuredAcres` before pricing the shortfall. The persisted `pp_claimed:<crop>:<yearIndex>` marker is the shared cross-path claim identity.
  - `src/farmbench/engine/finance/insurance-night.ts` — `insuranceSettlementNight` fraud audit compares `cropInsuredAcres = Math.max(0, policy.insuredAcres - preventedAcres)` against `plantedAcres * 1.05`, so prevented acres cannot double-count the same planted ground.
- **Intentional behaviour change:** a zoned field with a current-year prevented-planting encumbrance can no longer be planted or harvested; a crop-loss indemnity is priced on `insuredAcres − preventedAcres`.
- **Tests:** `tests/unit/entity-readiness/finance-crop-insurance-policy.test.ts` — `CIE-04 zoned paths honour the prevented-planting encumbrance` (3 tests: zoned plant refused, zoned harvest refused, indemnity base excludes prevented acres). Existing `tests/unit/entity-readiness/insurance-acreage-authority.test.ts` ("claimed prevented-planting acres cannot be planted again") also passes.

### CIE-05 — High — Implemented and verified

- **Files / symbols changed:** `src/farmbench/engine/insurance-engine.ts` — `settleDuePreventedPlanting` resolves the policy identity earlier and now drops the due item with notice code `PREVENTED_PLANTING_COVERAGE_VOID` (no ledger entry) when `coverageVoidForFilings(...)` is voided, the policy is undefined/cancelled/outside `cropPolicyCoversDay(policy, clock.yearIndex, clock.day)`, or `policy.settledYear === clock.yearIndex`.
- **Intentional behaviour change:** a scheduled prevented-planting item whose coverage never attached or whose policy is cancelled/settled no longer pays.
- **Tests:** `tests/unit/entity-readiness/finance-crop-insurance-policy.test.ts` — `CIE-05 prevented-planting settlement re-checks coverage void and policy status` (3 tests: coverage void drops with notice, cancelled policy drops, timely active policy still pays). Fixture `tests/disaster-aid-cap.test.ts#floodCampaignState` now records the timely `filed:insurance_sales_closing` marker; `tests/unit/engine/insurance-night-wiring.test.ts` enabled-indemnity test now attaches a real policy.

### CIE-06 — Medium — Implemented and verified

- **Files / symbols changed:** `src/farmbench/engine/insurance-engine.ts` — `preventedPlantingAcresBlock` already filtered on `plantingYear === yearIndex`; it now also sums current-year zone-level stands (`field.zones[].cropStand`) when no whole-field stand exists.
- **Tests:** `tests/unit/entity-readiness/finance-crop-insurance-policy.test.ts` — `CIE-06 prevented-planting acre block is year- and zone-aware` (2 tests: prior-year stand does not block; current-year zone-level stand blocks with exact acres).

### CIE-07 — Low — Implemented and verified

- **Files / symbols changed:** `src/farmbench/tools/registry/insurance.ts` — `report_crop_loss` `MISSING_DOCUMENT` reply returns state-derived `missing` (`acreage_report` / `proof_of_loss`), `enablingTool` (`file_acreage_report` or `close_program_documents`) and `enablingTools`. Engine helper `missingCropClaimDocuments` added in `src/farmbench/engine/insurance-engine.ts`.
- **Tests:** existing `tests/unit/entity-readiness/finance-crop-insurance-policy.test.ts` — `CI-15 MISSING_DOCUMENT names the missing item and enabling tool` (2 tests) passes.

### CIE-08 — Low — Implemented and verified

- **Files / symbols changed:** `src/farmbench/tools/registry/observe.ts` — `get_insurance_status` policy records now publish `readiness` (`cropClaimReadiness(policy, yearIndex, day, claimDocumentsFiledForCrop(...))`), `nextEnablingTool` (`appeal_insurance_denial` / `enroll_insurance` / `file_acreage_report` / `close_program_documents` / `advance_one_day` / `report_crop_loss`) and `claimBlockedReason` parsed from the latest `INSURANCE_CLAIM_BLOCKED` notice for that policy.
- **Tests:** `tests/unit/entity-readiness/finance-crop-insurance-policy.test.ts` — `CIE-08 status readout publishes claim readiness and next tool` (3 tests: hold → `advance_one_day`, missing docs → `file_acreage_report`, ready → no next tool).

### Shared-tree / environment notes

- `bun run types` (whole-repo `tsc --noEmit`) did not complete within 180 s under parallel-worker load; scoped `bunx biome check --diagnostic-level=error` over the touched files is clean and the touched test suites pass.
- `tests/unit/engine/insurance-night-wiring.test.ts` still has two appeal tests enrolling 100 acres on a 40-acre opening, which fail with `INVALID_ACRES` from the pre-existing insurance-acreage-authority enforcement (unrelated to these findings and not modified here).
