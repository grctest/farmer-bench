# Stage 5: Claims and programs

## Evidence matrix

| Check | Source symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Crop-loss notice | `insurance-engine.ts#reportCropLossNotice` (799-845) | source-verified | Guarded |
| Claim readiness | `insurance-engine.ts#cropClaimReadiness` (864-894) | source-verified | Guarded |
| Appeal decision | `insurance-engine.ts#insuranceAppealDecision` (553) | source-verified | Guarded |
| Program approval | `programs.ts#programApproved` (29) | source-verified | Guarded |
| Stacking conflict | `programs.ts#programStackingConflict` (78) | source-verified | Guarded |
| Rejection taxonomy | `programs.ts` (578-614) | source-verified | Guarded |
| Insurance tool codes | `registry/insurance.ts` (515,562,571) | source-verified | Guarded |
| `CLAIM_LATE` emitter | none found | source-verified | **Mismatch (NC-2)** |

## Per-stage trace

- **Tool/schema**: `apply_grant`, `enroll_crp`, insurance claim tools.
- **Registration/availability**: normal.
- **Handler**: program decisions return `MISSING_DOCUMENT`, `PROGRAM_CONFLICT`, `PRACTICE_BEFORE_APPROVAL`, `DISASTER_PREREQUISITE_MISSING` from `programs.ts:578-614`.
- **Engine mutation**: claim fields (`claimNoticeMet`, `claimDocumentsComplete`, `adjusterHoldUntilDay`) persist on the policy.
- **Scheduler/Night caller**: insurance settlement Night pass.
- **Persisted state/invariants**: `assertInsuranceState` requires a noticed, documented, covered claim before a payout.
- **Observation/alert**: `late_notice`, `missing_documents`, `adjuster_hold` reasons; `INSURANCE_CLAIM_LATE` from the insurance tool.
- **Ledger/NAV**: no indemnity until ready.
- **Source symbol file:line**: `src/farmbench/engine/insurance-engine.ts:553,799-894`; `src/farmbench/engine/programs.ts:29,78,578-614`.
- **Evidence class**: source-verified.

## NC-2

The prompt names `CLAIM_LATE`. `grep CLAIM_LATE src/farmbench` finds it only in the code inventory (`tool-codes.ts:185,684`); the live insurance path emits `INSURANCE_CLAIM_LATE` (`registry/insurance.ts:562,571`). A test expecting `CLAIM_LATE` would not match the observed code.

Enhancement pass: the design doc repeats the stale name - `lat.md/error-model.md:23` lists `CLAIM_LATE` among the insurance codes. `INSURANCE_CLAIM_LATE` is registered at `tool-codes.ts:270,731`.

Runtime: not re-probed.
