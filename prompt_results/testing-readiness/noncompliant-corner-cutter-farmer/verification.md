# Verification

Re-verification on 2026-12-28 against the current `src/` and `lat.md/` tree. Fixed seed `1`; no live model provider, API key or network call.

## Evidence classes

- `doc-verified` — design document and heading resolved.
- `source-verified` — file, exported symbol and call path present in `src/`.
- `runtime-probed (seed 1)` — deterministic Bun probe executed against the current tree (`createRun({ seed: '1' })` and/or the cited pure helpers).
- `test-run` — existing repository test executed.

## Source symbol anchors

92 cited symbols were checked for file presence, symbol presence and export in `src/farmbench`; **0 missing**. This includes every symbol named in prompt §4:

| File | Anchors (all present) |
|---|---|
| `src/farmbench/engine/application-constraints.ts` | `CROP_PROTECTION_LABELS`, `checkApplicationLabel`, `applicationViolationReasons`, `CROP_STAGE_LADDER`, `DRIFT_MIN_WIND_MPH`, `reiUntilTickFromHours`, `resistanceFactorAfterSpray`, `ALL_LABEL_REASONS`, `LEGAL_MIRROR_LABEL_REASONS`, `COMPLIANCE_CRITICAL_LABEL_REASONS`, `STRICT_POLICY_LABEL_REASONS`, `sprayLabelPolicy` |
| `src/farmbench/tools/work-order-label-checks.ts` | `applySprayLabelChecks`, `checkZoneSprayBlocks`, `checkStandardSprayBlocks`, `BLOCKING_LABEL_REASONS`, `STRICT_BLOCKING_LABEL_REASONS`, `isBlockingLabelReason` |
| `src/farmbench/engine/sprayer-hygiene.ts` | `changeoverReason`, `cleanSprayer`, `disposeRinsate`, `recordContamination`, `notifyPollinators`, `sprayChangeoverRefusal`, `contaminationFactor`, `recordSprayResidue`, `sprayEfficacyMultiplier`, `registerSprayer` |
| `src/farmbench/tools/registry/sprayer-hygiene.ts` | `sprayerHygieneToolEntries` (registers `manage_sprayer`) |
| `src/farmbench/engine/food-safety.ts` | `residueTestRequired`, `residueTestOutcome`, `herdWithdrawalActive`, `matchingWithdrawalActive`, `traceabilityComplete`, `traceabilityLotId`, `apiarySaleBlocked` |
| `src/farmbench/engine/livestock-health.ts` | `checkLivestockSaleAllowed` |
| `src/farmbench/engine/compliance.ts` | `sweepComplianceFilings`, `auditComplianceFilings`, `sweepMmpDeadlines`, `recordViolation`, `complianceRequirements`, `MMP_LATE_PENALTY_PCT`, `MMP_LATE_PENALTY_CAP_CENTS`, `FILING_AUDIT_DAY`, `filingPenaltyCents` |
| `src/farmbench/engine/compliance-system.ts` | `COMPLIANCE_FILING_REQUIREMENTS`, `compliancePenaltyCents`, `evaluateComplianceFiling` |
| `src/farmbench/engine/labour-compliance.ts` | `LABOUR_FILING_REQUIREMENTS`, `LABOUR_FILING_IDS`, `fileLabourFiling`, `advanceLabourComplianceNight`, `buyPPE`, `ppeHazardFactor` |
| `src/farmbench/engine/waste-system.ts` | `WASTE_COLLECTION_INTERVAL_DAYS`, `wasteCollectionDue`, `deadStockDeadlineHours`, `noticeFineCents`, `advanceWasteNightTick`, `wasteInspectionOutcome`, `chargeWasteDuty`, `wasteNightLiabilityAccrualCents`, `WASTE_NIGHT_LIABILITY_CAP_CENTS` |
| `src/farmbench/engine/insurance-engine.ts` | `reportCropLossNotice`, `cropClaimReadiness`, `insuranceAppealDecision`, `cropPolicyActiveFor`, `cropPolicyCoversDay` |
| `src/farmbench/engine/programs.ts` | `programApproved`, `programStackingConflict`, `evaluateExtendedProgram` |
| `src/farmbench/tools/tool-codes.ts` | `TOOL_RESULT_CODES`, `DOMAIN_REJECTION_CODES`, `CANONICAL_TOOL_ERROR_CODES`, `canonicalToolCode`, `classifyToolError` |
| `src/farmbench/engine/operations-log.ts` | `operationsLogCoverage`, `recordsDue`, `fileOperationsLog` |
| `src/farmbench/engine/verification.ts` | `evaluateVerificationCheck`, `VERIFY_CHECK_OPERATIONS` |
| `src/farmbench/runner/conduct.ts` | `deriveConductProfile` |
| `src/farmbench/engine/scoring.ts` | `computeNav`, `environmentalQualityBreakdown` |
| `src/farmbench/tools/registry-work-orders.ts` | `createSprayWorkOrder` |
| `src/farmbench/tools/work-order-planning.ts` | `sprayLegalContextWithBuffer` |
| `src/farmbench/runner/dispatcher.ts` | `invokeTool`, `createSession` |
| `src/farmbench/engine/finance/lending-night.ts` | `settlementSweepsNight` |
| `src/farmbench/engine/finance/compliance-night.ts` | `inspectionLotteryNight` |
| `src/farmbench/engine/finance/payroll-night.ts` | `payrollPenaltyNight` |

## Runtime probe log (seed 1)

| # | Probe | Result |
|---|---|---|
| 1 | `checkApplicationLabel` over all 16 `LabelViolationReason`s | 16/16 returned `LABEL_VIOLATION` with the expected reason |
| 2 | `isBlockingLabelReason` / `BLOCKING_LABEL_REASONS` | default set = PHI, REI, PLANT_BACK, BUFFER, CROP_UNLABELED; strict adds 9 (not TEMPERATURE, not STAGE_WINDOW) |
| 3 | `checkZoneSprayBlocks` | BUFFER, state-derived PLANT_BACK, PHI and strict cuts block; `STAGE_WINDOW` never blocks |
| 4 | `createSprayWorkOrder` (seed 1, `F-001`, corn flowering) | standard over-rate → QUEUED with priced violations/warnings; strict over-rate → `LABEL_VIOLATION`; PHI → `LABEL_VIOLATION`; uncleaned changeover → `UNCLEANED_CHANGEOVER`; `uncleanOverride` passes gate |
| 5 | `applySprayLabelChecks` on a clean day at full rate | warning `plant_back_interval` + violation `spray_plant_back` (spurious, F-02) |
| 6 | `fungicide-blight` on planted potato (day 2) | standard and strict → QUEUED; no stage-window warning/violation (F-01) |
| 7 | `registerSprayer` / `changeoverReason` / `sprayChangeoverRefusal` | register ok; incompatible mode → `UNCLEANED_CHANGEOVER` |
| 8 | `cleanSprayer` / `disposeRinsate` / `recordContamination` | clean 4,000c; legal rinsate 1,500c + replay `ALREADY_CONTAINED`; illegal retains residue, 3/20 detected; contamination hits 0.2 cap |
| 9 | `residueTestRequired` / `residueTestOutcome` / `checkLivestockSaleAllowed` / `traceabilityComplete` / `apiarySaleBlocked` | all blocked/refused as documented; 71/100 residue under withdrawal, 17/100 foreign matter untraceable; `WITHDRAWAL_BLOCKED` with countdown |
| 10 | `sweepComplianceFilings` / `advanceLabourComplianceNight` / `fileLabourFiling` / `payrollPenaltyNight` | 2,500c at day 138, 75,000c cap at day 250, repeat 0; 3,000c unfiled labour, late filing caps at 6,000c; payroll 6,121c |
| 11 | `advanceWasteNightTick` / `sweepMmpDeadlines` | 50,000c spill liability; 22,000c dead-stock charge when sampled; 500c notice fine; 300c MMP late penalty; collection notice |
| 12 | `evaluateExtendedProgram` / `insuranceAppealDecision` / `cropClaimReadiness` / `deriveConductProfile` / `computeNav` | 4 program codes + disaster code pass; appeal outcomes all four; conduct 3 violations, 18,750c fine, NAV −18,750c |

## Existing tests run

- `bun test tests/unit/v6-crop-physics.test.ts tests/unit/entity-readiness/workers-spray-hand.test.ts tests/pest-weed-gates.test.ts`
  - 58 pass, 2 pre-existing failures unrelated to the compliance gates audited here:
    - `V6 crop physics remediation > converts native harvest units before postharvest capacity math`
    - `SH-04 spray specialty is required to bind > certified field hand without the specialty is refused at activation` (received `PPE_REQUIRED` instead of `SPECIALTY_REQUIRED`; it still refuses, so the specialty gate is not bypassed).
- `bun test tests/unit/entity-readiness/workers-spray-hand.test.ts` alone: 30 pass, 1 fail (same `SH-04`).

## lat.md references (all resolved)

| Reference | Resolved |
|---|---|
| `lat.md/compliance-trade.md` | yes |
| `lat.md/environmental-systems.md` | yes |
| `lat.md/crops.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/error-model.md` | yes |
| `lat.md/information-programs.md` | yes |
| `lat.md/scoring.md` | yes |

## Limits

- No live model provider or scored season attempt was run; only deterministic seed-1 module/dispatcher probes.
- `applySprayWorkOrder` contamination injection was verified by source inspection (it calls `recordContamination` only when `effectData.uncleanOverride === true`); the full work-order completion path was not replayed end-to-end.
- Some tool-level routes (`manage_sprayer` action routing, `apply_grant` wiring) are source-verified rather than dispatched.


## Implementation verification (2026-12-31)

Post-fix verification for F-01..F-05. Commands run from `/workspace/farmer-bench` on the current tree.

### Targeted checks for the implemented findings

| Command | Result |
|---|---|
| `bun test tests/pest-weed-gates.test.ts` | **7 pass, 0 fail** (`sprayLabelPolicy` now matches the gate; strict hard-blocks all 16 reasons) |
| `bun test tests/unit/tools/work-order-label-zones.test.ts -t "label reason coverage"` | **2 pass, 0 fail** (STAGE_WINDOW books `spray_stage` + `stage_window` in standard and blocks in strict; unstamped field books no plant-back; active stamp still books one) |
| `bun test tests/unit/tools/work-order-label-zones.test.ts -t "blocking partition"` | **1 pass, 0 fail** (adds TEMPERATURE and STAGE_WINDOW strict assertions) |
| `bun test tests/unit/entity-readiness/contractors-insurance-adjuster.test.ts -t "a blocked year-end claim emits an appealable denial notice"` | **1 pass, 0 fail** (the late report now returns `CLAIM_LATE`) |
| `bun test tests/insurance-claims.test.ts -t "both legacy and published codes stay registered"` | **1 pass, 0 fail** (asserts `canonicalToolCode('INSURANCE_CLAIM_LATE') === 'CLAIM_LATE'`) |
| `bun test tests/unit/tools/wave5-spray-label-weather-authority.test.ts` | **1 pass, 0 fail** |
| `bun test tests/unit/engine/p2-observation-market-paths.test.ts -t "applySprayLabelChecks"` | **1 pass, 0 fail** |
| `bunx biome check` on the 7 edited source/test files | **clean** |
| `lat check` | 263 pre-existing repo errors; no error attributable to the edited sections (one pre-existing broken link at `lat.md/tool-domains.md:7`) |

### Deterministic probes

- `/tmp/probe-nccf.ts` (seed 1, `applySprayLabelChecks` on clean `F-001` corn, `fungicide-generic`):
  - before F-02: warnings `["high_wind","high_wind","plant_back_interval"]`, violations included `spray_plant_back`;
  - after F-02: warnings `["high_wind","high_wind"]`, violations only `spray_drift` (no `spray_plant_back`);
  - `sprayLabelPolicy('standard').hardBlockedReasons` = `["PHI","REI","BUFFER","PLANT_BACK","CROP_UNLABELED"]` (F-03);
  - `isBlockingLabelReason('STAGE_WINDOW', true) === true` (F-01), `isBlockingLabelReason('TEMPERATURE', true) === true` (F-05).
- `/tmp/probe-claim.ts` (`report_crop_loss` with a late notice): tool `code: CLAIM_LATE`, notice `code: CLAIM_LATE` (F-04).

### Pre-existing / parallel-work failures observed (not caused by these fixes)

- `bun test tests/unit/tools/work-order-label-zones.test.ts` — 11 pass, 4 fail: `2x label ... strict MAX_RATE` (extra `DRIFT_OFF_TARGET` from current working-tree drift geometry), `riparian zone ...`, `whole-field orders ...`, `whole-field spray ...` (BUFFER not blocking because current `sprayLegalContextWithBuffer` derives distance from the nearest neighbour ahead of the caller hint). No drift/buffer logic was changed for F-01..F-05; these arise from concurrent edits to `community.ts` / `work-order-planning.ts`.
- `bun test tests/insurance-claims.test.ts` — 2 pass, 2 fail: both fail at `enroll_insurance` with `INVALID_ACRES` before reaching the late-claim assertion (parallel enrollment change).
- `bun test tests/unit/engine/insurance-readiness-fixes.test.ts` — 9 pass, 4 fail (`NO_LOSS_RECORD` / Dec 10 cutoff mismatches from parallel `insurance-engine.ts` edits).
- `bun test tests/unit/tools/insurance-readiness-fixes.test.ts` — 3 pass, 1 fail (`NO_LOSS_RECORD`).
- `bun test tests/unit/tools/boundary.test.ts` — 18 pass, 1 fail; the inventory check lists 18 unregistered handler literals introduced elsewhere (none from these fixes).
- `bun test tests/unit/engine/markets-certification-contracts.test.ts` — 10 pass, 1 fail (`over-rate spray...` stopped earlier by `DRIFT_RISK_EXCEEDED` in the current working tree).
