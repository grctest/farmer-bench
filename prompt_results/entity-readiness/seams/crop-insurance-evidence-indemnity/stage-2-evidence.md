# Stage 2 — Evidence

## Scope

`claimDocumentsFiledForCrop` must read filed documents (a current-year acreage report plus a proof-of-loss/program document for the crop); a hand-built flag or caller attestation must not satisfy readiness.

## Evidence matrix

| Gate | Public tool / handler | Mutation | Night caller | Observation | Ledger effect | Source symbol (current tree) | Class |
|---|---|---|---|---|---|---|---|
| Exposed | `file_acreage_report` order 36.11 phase `M/A/E` (`src/farmbench/tools/registry/finance.ts:2020`); `close_program_documents` order 27.4 phase `M/A/E` (`src/farmbench/tools/registry/programs.ts:1836`); `report_crop_loss` order 23.2 phase `M/A/E` (`src/farmbench/tools/registry/insurance.ts:555`) | — | — | `get_programs` exposes `filedAcreage`; `get_insurance_status` exposes policy claim fields | — | `financeToolEntries`, `programsToolEntries`, `insuranceToolEntries` | source-verified |
| Reachable | `close_program_documents` requires a non-empty `requiredDocuments` (known `programId` or caller list) and `documents`; `unbackedCropProofs` requires a recorded field event (`event.affectedSystems` includes `fields`) and a filed acreage for the crop, else `NO_LOSS_RECORD` (`src/farmbench/tools/registry/programs.ts:473`) | writes `program_doc:<document>` entries and a `program_docs_closed:` marker only when the closure is complete | — | `MISSING_DOCUMENT` returns the missing list | — | `unbackedCropProofs`, `programDocumentClosureStatus`, `programDocFiledKey` (`programs.ts:814`) | source-verified |
| Executed | `report_crop_loss` calls `claimDocumentsFiledForCrop(state, yearIndex, policy.cropId ?? 'corn')` | no state change on failure; returns `MISSING_DOCUMENT` with reason "a filed acreage report and proof-of-loss document are required" | — | response includes `documentsComplete`, `ready`, `readiness`, `adjusterHoldUntilDay` | — | `report_crop_loss` handler (`src/farmbench/tools/registry/insurance.ts:752`) | source-verified |
| Effective | `claimDocumentsFiledForCrop` reads `programsState.applications`: `filedAcreageFor(...)` non-null and a `program_doc:` entry whose `proofOfLossCrop(document)` equals the crop | `proofOfLossCrop` rejects underscore-joined `proof_of_loss_corn` (`tokens.indexOf('proof_of_loss') < 0` → null) and accepts `proof_of_loss:corn`, `proof_of_loss/corn`, `corn:proof_of_loss`, `corn/proof_of_loss` | `insuranceSettlementNight` passes the freshly derived boolean into `cropClaimReadiness(..., claimDocumentsFiledForCrop(...))` (`insurance-night.ts:395-399`) | denial notice reason `missing_documents` | — | `claimDocumentsFiledForCrop` (`src/farmbench/engine/insurance-engine.ts:1107`), `proofOfLossCrop` (`:1090`), `cropClaimReadiness` (`:1211`) | source-verified |
| Observable / recoverable | caller-supplied `documentsComplete` is listed in `ignoredArgs` and never read | — | — | `MISSING_DOCUMENT` reason is specific but omits `enablingTool` (CIE-07) | — | `report_crop_loss` handler | source-verified |
| Invariant | `assertInsuranceState` rejects `settledCents > 0` unless `claimDocumentsComplete === true`, `claimNoticeMet === true` and `claimYearIndex === settledYear` (`src/farmbench/engine/state/invariants-insurance.ts:113-119`) | — | — | — | — | `assertInsuranceState` | source-verified |

## Trace

Evidence is state-derived end to end. `file_acreage_report` writes the day-bearing `acreage_report:<year>:<crop>:<acres>:<day>` key and a `complianceFiledKey('acreage_report', …)`; `close_program_documents` persists `program_doc:<document>` after the field-event/acreage precondition; `claimDocumentsFiledForCrop` reads both and ignores any caller assertion. `report_crop_loss` refuses `MISSING_DOCUMENT` when the evidence is absent and marks caller `documentsComplete` in `ignoredArgs`. The persisted `claimDocumentsComplete` flag is only ever set from the state-derived value in `reportCropLossNotice`, and the settlement path re-derives it from current state.

## Verdict

**Fully functional (source-verified).** A hand-built flag cannot satisfy readiness. CIE-01/CIE-02 remain resolved.

## Findings

- CIE-07 (Low): the `MISSING_DOCUMENT` reply on `report_crop_loss` omits `enablingTool`, so the agent is not told to call `file_acreage_report` / `close_program_documents`.
- CIE-06 (Medium, shared with stage 5): `preventedPlantingAcresBlock` reads only field-level `cropStand`, so a planted zoned field still passes the prevented-planting evidence gate.
