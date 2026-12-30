# Stage 3 — Readiness

## Scope

`cropClaimReadiness` must decide whether an indemnity may be considered, with a specific denial when the notice window, evidence or adjuster hold is unmet.

## Evidence matrix

| Gate | Public tool / handler | Mutation | Night caller | Observation | Ledger effect | Source symbol (current tree) | Class |
|---|---|---|---|---|---|---|---|
| Exposed | `report_crop_loss` (`src/farmbench/tools/registry/insurance.ts:555`); `appeal_insurance_denial` (`:1157`); `get_insurance_status` (`src/farmbench/tools/registry/observe.ts:1263`) | — | — | `get_insurance_status` returns `holdActive`/`holdCleared` | — | `insuranceToolEntries`, `observeToolEntries` | source-verified |
| Reachable | `report_crop_loss` requires a current policy (year + status), loss within coverage start, `reportedDay === clock.day`, and state-derived documents | writes `claimYearIndex`, `claimLossDay`, `claimReportedDay`, `claimNoticeMet`, `adjusterHoldUntilDay`, `claimDocumentsComplete`, `claimTimelinessReason` via `reportCropLossNotice`; emits `INSURANCE_CLAIM_FILED` or `INSURANCE_CLAIM_LATE` | — | response returns `ready`, `readiness`, `adjusterHoldUntilDay`, `timelinessReason` | — | `reportCropLossNotice` (`src/farmbench/engine/insurance-engine.ts:1146`), `recordedCropLossDay` (`:1132`), `rmaClaimTimeliness` (`calibrated-finance.ts:268`) | source-verified |
| Executed | `cropClaimReadiness(policy, yearIndex, day, documentsFiled?)` | precedence: `no_claim` → `late_notice` → `missing_documents` → `adjuster_hold` → `ready` | `insuranceSettlementNight` calls it with `claimDocumentsFiledForCrop(...)` (`insurance-night.ts:395`) | `INSURANCE_CLAIM_BLOCKED` notice carries the reason; `claimDenialNotice` also writes an `INSURANCE_CLAIM_DENIED` denial notice; response `readiness` on `report_crop_loss` | — | `cropClaimReadiness` (`src/farmbench/engine/insurance-engine.ts:1211`) | source-verified |
| Effective | Settlement refuses payment (leaves ledger untouched; stamps `settledYear`, `settledCents: 0`) whenever `ready === false` | — | `insuranceSettlementNight` (`src/farmbench/engine/finance/insurance-night.ts:180`, block at `395-421`) | block reason `no_claim` / `late_notice` / `missing_documents` / `adjuster_hold` | none posted on denial | `cropClaimReadiness`, `insuranceSettlementNight` | source-verified |
| Observable / recoverable | `appeal_insurance_denial` resolves the recorded denial (`findInsuranceClaimDenial`), applies `insuranceAppealDecision` on a denial-anchored 60-day window, ignores caller amount/date/evidence overrides, and pays on `accepted` | posts `cash`/`other_income` on appeal; writes `INSURANCE_APPEAL_GRANTED` | — | appeal response has `reason` (`not_denied`, `late`, `insufficient_evidence`, `accepted`) and `windowBasis:'denial_day'` | appeal payment: debit `cash`, credit `other_income` | `findInsuranceClaimDenial` (`:999`), `insuranceAppealDecision` (`:861`), `insuranceAppealAlreadyGranted` (`:1049`) | source-verified |
| Exposure gap | `get_insurance_status` does not compute or publish `cropClaimReadiness`'s reason or a `nextEnablingTool` | — | — | status only exposes raw claim fields and hold booleans | — | `get_insurance_status` | source-verified |

## Trace

`report_crop_loss` records the loss with the 72-hour notice check (`CROP_CLAIM_NOTICE_DAYS = 3`) and a seven-day adjuster hold (`CROP_ADJUSTER_HOLD_DAYS = 7`), then exposes the immediate readiness result. At day-365 Night, `insuranceSettlementNight` evaluates `cropClaimReadiness` with the freshly derived document flag; a not-ready claim sets `settledCents: 0`, emits `INSURANCE_CLAIM_BLOCKED` with the exact reason, and emits an `INSURANCE_CLAIM_DENIED` notice that `appeal_insurance_denial` can later overturn. No indemnity is posted on refusal.

## Verdict

**Partially functional (source-verified).** The gate and denial path are effective and recoverable through `appeal_insurance_denial`, but the status tool does not publish the derived readiness reason or the next enabling tool (CIE-08).

## Findings

- CIE-08 (Low): `get_insurance_status` exposes only raw claim fields and `holdActive`/`holdCleared`; the `cropClaimReadiness` reason and one-tool recovery path are not disclosed after a blocked settlement.
- CIE-05 (High, shared with stage 5): the prevented-planting settlement bypasses this readiness/coverage-void gate entirely.
