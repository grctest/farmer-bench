# Verification

## Fixed setup

Seed 42, `realism_v1`, "standard diversified farm", 365 days. No model provider or dispatcher probe; runtime **not re-probed**.

## What was verified

- Label check and block taxonomy: `application-constraints.ts:521-649`; `work-order-label-checks.ts:276-348,363-512`.
- Default label-policy selection: `work-order-label-checks.ts:337-348`; absence of any default setter via `grep labelPolicy`.
- Sprayer hygiene helpers and their real spray-path caller: `sprayer-hygiene.ts:276,296,589,699,775`; `crop-operations.ts:1301`.
- Food-safety and livestock sale gates: `food-safety.ts:47-67,382,816-857`; `livestock-health.ts:200-244`.
- Compliance sweep/audit and Night wiring: `compliance.ts:316-399,482`; `finance/lending-night.ts:119-159`.
- Insurance claim and program decisions: `insurance-engine.ts:553,799-894`; `programs.ts:29,78,578-614`.
- Conduct profile: `runner/conduct.ts:392`.

## What was not verified

- Runtime gate behaviour and actual fine/penalty magnitudes.
- Full waste-system and labour-compliance internals beyond their Night wiring and cited symbols.
- Whether the strict default is intentional despite the tool text (NC-1 needs an owner decision).

## rg / grep queries used

- `checkApplicationLabel|CROP_PROTECTION_LABELS|CROP_STAGE_LADDER|DRIFT_MIN_WIND_MPH|reiUntilTickFromHours|resistanceFactorAfterSpray` in `application-constraints.ts`.
- `applySprayLabelChecks|BLOCKING_LABEL_REASONS|checkZoneSprayBlocks` in `work-order-label-checks.ts`.
- `changeoverReason|cleanSprayer|disposeRinsate|recordContamination|notifyPollinators` in `sprayer-hygiene.ts`.
- `residueTestRequired|residueTestOutcome|herdWithdrawalActive|traceabilityComplete` in `food-safety.ts`.
- `sweepComplianceFilings|auditComplianceFilings` in `compliance.ts`.
- `reportCropLossNotice|cropClaimReadiness|insuranceAppealDecision` in `insurance-engine.ts`.
- `programStackingConflict|programApproved` in `programs.ts`.
- `PRACTICE_BEFORE_APPROVAL|PROGRAM_CONFLICT|MISSING_DOCUMENT|DISASTER_PREREQUISITE_MISSING|CLAIM_LATE` across `src/farmbench`.
- `labelPolicy` across `src/farmbench` (4 hits, all reads) and `lat.md` (none).

## Evidence summary

- Source-verified: all matrices.
- Committed-artifact: none.
- Runtime-probed: none.
- Historical: none.

## Enhancement pass

Re-checked each finding against the current tree with read-only file access (no run, test, provider or lat CLI; no dispatcher probe authorized).

- **Re-verified:** `tools/work-order-label-checks.ts:276-313,337-348,463-464,499`; `tools/registry/field-work.ts:349-357`; `tools/tool-codes.ts:72-80,185,684`; `tools/registry/insurance.ts:540-584`; `engine/crop-operations.ts:1288-1317`; `engine/sprayer-hygiene.ts:270-284,585-596`; `engine/programs.ts:570-619`; `engine/insurance-engine.ts:545-564`; `engine/compliance.ts:307-419`; `engine/finance/compliance-night.ts:30-123`; `lat.md/error-model.md:15,21-23`.
- **Could not be re-verified:** runtime gate behaviour, actual fine/penalty magnitudes, whether the strict default is intentional, and the full waste/labour internals - all need an owner decision or a runtime probe ("runtime not re-probed").
- **Queries used:** grep for `labelPolicy`, `CLAIM_LATE`, `isBlockingLabelReason|strictLabelPolicy|BLOCKING_LABEL_REASONS`, `HARNESS_ERROR`, `harnessErrors`; targeted reads of the ranges above.
- **Evidence-class summary:** source-verified only. Counts: confirmed 1, corrected 1, invalidated 0, new 1.
