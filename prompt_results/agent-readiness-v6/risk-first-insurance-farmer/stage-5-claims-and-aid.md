# Stage 5 — Claims and aid

Stage verdict: **Fully functional by source**. Evidence: **source-verified** (F16-01 fixed and re-verified).

## Scope

`report_crop_loss`, `claim_prevented_planting`, `appeal_insurance_denial`, `claim_non_crop_loss`, `claim_disaster_aid`, `apply_grant`; event/policy/asset evidence, notice windows, required documents, deduplication, denial codes and the Night caller for prevented-planting settlement.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | claim/aid tools registered once with exact actions. | source-verified |
| Reachable | Policy/event/asset prerequisites and notice windows. | source-verified |
| Executed | `reportCropLossNotice`, `insuranceAppealDecision`, `evaluateDisasterAid`, `evaluateExtendedProgram` mutate state. | source-verified |
| Effective | `documentsComplete` derived from `claimDocumentsFiledForCrop` (insurance.ts:371); caller flag echoed in `ignoredArgs` (F16-01). | source-verified |
| Observable/recoverable | Denial codes and required documents disclosed. | source-verified |
| Settled/durable | Indemnities/appeal payments/grants post once; dedupe keys. | source-verified |
| Repeatable/economical | `settleDuePreventedPlanting` Night caller; duplicate claims rejected. | source-verified |

## Complete trace

- **Public tool / action and schema:** `report_crop_loss`, `claim_prevented_planting`, `appeal_insurance_denial`, `claim_non_crop_loss`, `claim_disaster_aid`, `apply_grant`.
- **Registration and availability predicate:** `insuranceToolEntries`, `disasterAidToolEntries`, `programsToolEntries`.
- **Handler:** `reportCropLossNotice`, `insuranceAppealDecision`, `resolveNonCropLoss`, `evaluateDisasterAid`, `evaluateExtendedProgram`.
- **Engine mutation:** Claim/appeal/grant records and receivables persist; state-derived evidence only.
- **Scheduler / Night caller:** `settleDuePreventedPlanting` invoked by insurance Night system.
- **Persisted state and invariants:** Dedupe keys; `assertStateInvariants`.
- **Observation / alert:** Denial codes and document requirements with enabling tools.
- **Ledger / NAV / settlement:** Indemnities/appeals/grants post once to cash/receivable.

Exact source symbols: src/farmbench/engine/insurance-engine.ts#reportCropLossNotice / #insuranceAppealDecision:641 / #settleDuePreventedPlanting; src/farmbench/tools/registry/insurance.ts#claimDocumentsFiledForCrop:371; src/farmbench/engine/non-crop-insurance.ts#resolveNonCropLoss.

## Positive path

File a timely documented crop loss and appeal a denial with state-derived evidence; assert payment posts once.

## Negative / guard path

File a late or undocumented claim; assert a specific denial code with unchanged cash (caller `documentsComplete` ignored — F16-01).

## Findings raised in this stage

None (F16-01 fixed and re-verified). See `findings-and-fixes.md`.

## Evidence caveat

Source-only audit at commit `b22a8a34` (re-verified after `d65e9624`). No dispatcher, `bun test`, CLI or live provider run; runtime **not re-probed**. Persona: `--seed 1` (recorded, not executed); `standard` ruleset; `herd` detail; default opening; 365 days (1460 ticks).
