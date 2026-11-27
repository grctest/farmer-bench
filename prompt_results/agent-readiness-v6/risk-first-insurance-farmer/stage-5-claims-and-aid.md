# Stage 5 — Claims and aid

Stage verdict: Partially functional — notice windows, state-derived non-crop loss, event-linked aid, dedupe keys, and prevented-planting Night settlement are wired, but crop-claim document completeness is caller-attested.

## Scope

`report_crop_loss`, `claim_prevented_planting`, `appeal_insurance_denial`, `claim_non_crop_loss`, `claim_disaster_aid`, `apply_grant`; event/policy/asset evidence, notice windows, documents, dedupe, denial codes, and the live prevented-planting caller.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries`, `src/farmbench/tools/registry/disaster-aid.ts#disasterAidToolEntries`, `src/farmbench/tools/registry/programs.ts#programsToolEntries` | source-verified |
| Provider schema / fallback / aliases | `policyId`/`lossDay`/`reportedDay`/`documentsComplete`, `eventId`/`recordId` aliases via `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeToolCore`; `src/farmbench/runner/tool-validation.ts#validateToolArgs` | source-verified |
| Handler | `report_crop_loss` passes caller `documentsComplete` into `reportCropLossNotice`; non-crop handler calls `resolveNonCropLoss` (clamps caller hint to state evidence); appeal uses state field | source-verified |
| Engine mutation | `src/farmbench/engine/insurance-engine.ts#reportCropLossNotice`, `#cropClaimReadiness`, `#insuranceAppealDecision`, `#settleDuePreventedPlanting`; `src/farmbench/engine/non-crop-insurance.ts#resolveNonCropLoss`, `#claimPayoutCents`; `src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid` | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight` calls `settleDuePreventedPlanting` (line 96), composed by `src/farmbench/engine/finance-system.ts#createFinanceSystem` | source-verified |
| Persisted state / invariants | claim keys/dedupe in `state.insurance.policies` and `programsState.applications` | source-verified |
| Observation | claim notices (`INSURANCE_CLAIM_FILED`/`INSURANCE_CLAIM_LATE`), denial/appeal codes | source-verified |
| Ledger / NAV / scoring | indemnities/appeals/grants post cash or receivables once; `src/farmbench/engine/scoring.ts#computeDetailedNav` | source-verified |

## Positive path

A timely, documented claim clears the adjuster hold and `cropClaimReadiness` reports `ready` at year end; prevented planting settles in `settlementSweepsNight`; non-crop loss is clamped to incident/event/book-value evidence and the policy limit; disaster aid requires an active event, timely notice, documents, and state-backed filing agreement.

## Negative / guard path

`CLAIM_LATE`, `APPEAL_DENIED` (`no_denial`, `already_appealed`, `late`, `insufficient_evidence`), `NO_LOSS_RECORD`, `UNLINKED_EVENT`, `LATE_NOTICE`, `MISSING_DOCUMENT` reject with specific codes. The gap: `documentsComplete` is accepted from the caller with no state-backed check, so `cropClaimReadiness` can report `ready` without a filed proof of loss (F16-01).

## Source citations

- `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries`
- `src/farmbench/engine/insurance-engine.ts#reportCropLossNotice`, `#cropClaimReadiness`, `#insuranceAppealDecision`, `#settleDuePreventedPlanting`
- `src/farmbench/engine/non-crop-insurance.ts#resolveNonCropLoss`, `#claimPayoutCents`
- `src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid`
- `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight`

## Findings

- **F16-01 (High)** — `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries` accepts caller `documentsComplete` for `report_crop_loss`; see findings-and-fixes.md.
