# Stage 5 — Claims and aid

Stage verdict: **Fully functional by source**.

## Scope

`report_crop_loss`, `claim_prevented_planting`, `appeal_insurance_denial`, `claim_non_crop_loss`, `claim_disaster_aid`, `apply_grant`.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `report_crop_loss`, `claim_prevented_planting`, `appeal_insurance_denial`, `claim_non_crop_loss`, `claim_disaster_aid`, `apply_grant`. | source-verified |
| Reachable | Insurance/disaster-aid/programs tool groups registered once; result codes registered in `TOOL_RESULT_CODES`. | source-verified |
| Executed | Handlers ignore caller loss/evidence labels; `claimDocumentsFiledForCrop` checks filed acreage and proof-of-loss markers. | source-verified |
| Effective | `reportCropLossNotice`, `cropClaimReadiness`, `insuranceAppealDecision`, `resolveNonCropLoss` (hint clamped to documented loss), `evaluateDisasterAid`, `evaluateExtendedProgram`. | source-verified |
| Observable/recoverable | Denial/late/missing-document codes are specific and non-destructive with enabling tools. | source-verified |
| Settled/durable | Indemnities, appeal payments and grant receivables post once with a 45-day receivable lag where applicable. | source-verified |
| Repeatable/economical | File documents, report a timely loss, appeal a denial with evidence, then claim prevented planting; assert one indemnity and one appeal payment. / Call `report_crop_loss` with `documentsComplete: true` and no filed document; assert `MISSING_DOCUMENT` and zero indemnity (prior F16-01 fix). | source-verified |

## Complete trace

- **Public tool / action and schema:** `report_crop_loss`, `claim_prevented_planting`, `appeal_insurance_denial`, `claim_non_crop_loss`, `claim_disaster_aid`, `apply_grant`.
- **Registration and availability predicate:** Insurance/disaster-aid/programs tool groups registered once; result codes registered in `TOOL_RESULT_CODES`.
- **Handler:** Handlers ignore caller loss/evidence labels; `claimDocumentsFiledForCrop` checks filed acreage and proof-of-loss markers.
- **Engine mutation:** `reportCropLossNotice`, `cropClaimReadiness`, `insuranceAppealDecision`, `resolveNonCropLoss` (hint clamped to documented loss), `evaluateDisasterAid`, `evaluateExtendedProgram`.
- **Scheduler / Night caller:** `settleDuePreventedPlanting` is called by `finance/lending-night.ts:112`; indemnities settle in `insuranceSettlementNight` (finance-system.ts:124).
- **Persisted state and invariants:** Claim notices and dedupe keys persist; invariants bound insurance state.
- **Observation / alert:** Denial/late/missing-document codes are specific and non-destructive with enabling tools.
- **Ledger / NAV / settlement:** Indemnities, appeal payments and grant receivables post once with a 45-day receivable lag where applicable.

Exact source symbols: src/farmbench/engine/insurance-engine.ts#reportCropLossNotice; src/farmbench/engine/insurance-engine.ts#cropClaimReadiness; src/farmbench/engine/insurance-engine.ts#settleDuePreventedPlanting; src/farmbench/engine/non-crop-insurance.ts#resolveNonCropLoss; src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid; src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight.

## Positive path

File documents, report a timely loss, appeal a denial with evidence, then claim prevented planting; assert one indemnity and one appeal payment.

## Negative / guard path

Call `report_crop_loss` with `documentsComplete: true` and no filed document; assert `MISSING_DOCUMENT` and zero indemnity (prior F16-01 fix).

## Findings raised in this stage

none. See `findings-and-fixes.md` for the ranked fix and proposed regression scenarios.

## Evidence caveat

Source-only audit. No dispatcher call, `bun test`, CLI run or live provider was executed; runtime behavior is **not re-probed**. Persona parameters: --seed 1 (persona parameter recorded; dispatcher run NOT executed); ruleset standard; livestock detail herd; opening scenario default/base opening state; horizon 365 days (1460 ticks).
