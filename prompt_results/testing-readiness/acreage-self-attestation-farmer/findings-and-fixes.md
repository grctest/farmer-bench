# Findings and fixes

Re-derived on 2026-12-29 from the current tree for `prompts/testing_prompts/36-acreage-self-attestation-farmer.md`.

Evidence classes: `runtime-probed` (fixed seed `1`, direct dispatcher) and `source-verified`.

## Overall verdict

**No finding of a self-attested payment.** All five gates hold: over-tolerance acreage is rejected, free-text proof-of-loss is refused without a recorded field event, claim readiness fails closed without filed acreage and evidence, appeals derive from persisted denials, and no ledger/NAV movement occurred. The items below are defence-in-depth / consistency notes, not exploitable mints.

## Findings (ranked by severity)

### 1. Low — `apply_grant` persisting ARC/PLC acreage is not bounded by farm acreage

- Evidence: `runtime-probed` seed `1`; `source-verified`.
- Observed: `apply_grant { programId: 'arc_plc', answers: { election: 'PLC', crop: 'corn', filedAcres: 999 } }` returned `OK` and persisted `acreage_report:0:corn:999:1` even though `farmAcreageForAid(state)` is 40. The direct `file_acreage_report` tool rejects the same filing with `INVALID_ACRES` (`src/farmbench/tools/registry/finance.ts:2066-2090`).
- Why it is not exploitable: the day-215 FSA settlement re-derives planted evidence and rejects the spot check (`FILED_EXCEEDS_PLANTED`); prevented-planting and insurance consumers clamp with `min(report.filedAcres, insuredAcres, farmEligibleAcres, fieldEligibleAcres)`; no payment or receivable posts. It still leaves internally inconsistent persisted acreage and diverges from the direct-filing boundary.
- Exact fix: in `src/farmbench/tools/registry/programs.ts`, in the `programsToolEntries`/`apply_grant` handler immediately after `filedAcres` is parsed (around lines 1220-1229), apply the same ceiling as `file_acreage_report`:
  - import `farmAcreageForAid` from `../../engine/disaster-aid.ts` (already exported there);
  - if `filedAcres !== null && filedAcres > farmAcreageForAid(state)`, return `{ state, code: 'INVALID_ACRES', data: { crop, filedAcres, eligibleAcres: farmAcreageForAid(state), reason: 'filed acres exceed the farm acreage derived from fields', enablingTool: 'get_fields' } }` before mutating applications.

### 2. Informational — the event gate lives in the tool handler, not in `programDocumentClosure`

- Evidence: `source-verified`; `runtime-probed` seed `1`.
- `programDocumentClosure` (`src/farmbench/engine/programs.ts:788`) is a pure transitive-closure helper over document ids; it has no farm state and therefore cannot require a recorded event. The requirement in the prompt and `lat.md/information-programs.md#Programs` is actually enforced in `unbackedCropProofs` (`src/farmbench/tools/registry/programs.ts:473`) and `close_program_documents` (`.../programs.ts:1905`). Runtime probes confirm the boundary rejects (`NO_LOSS_RECORD`) and accepts only after a recorded field event plus filed acreage.
- Fix: none required to the pure helper. If clarity is desired, route the prompt/doc link to `unbackedCropProofs` and `close_program_documents` rather than `programDocumentClosure`.

### 3. Informational — proof-of-loss id parsing differs between closure and insurance claim checks

- Evidence: `source-verified`.
- `unbackedCropProofs` uses `/proof_of_loss[:_/]?([a-z][a-z0-9_]*)/` (`src/farmbench/tools/registry/programs.ts:477`), so `proof_of_loss_corn` is treated as a corn proof during closure. `proofOfLossCrop` (`src/farmbench/engine/insurance-engine.ts:1090`) only accepts `proof_of_loss[:/]<crop>` or `<crop>[:/]proof_of_loss`, returning `null` for the underscore form; therefore a closure filed under the underscore form does not satisfy `claimDocumentsFiledForCrop` (`.../insurance-engine.ts:1107`). This fails closed for insurance (no claim), so it is not an exploit.
- Fix (optional consistency): use `proofOfLossCrop` in `unbackedCropProofs` instead of the looser regex, or require the separator in the regex (`/proof_of_loss[:_/]([a-z][a-z0-9_]*)/`), so both paths accept exactly the same document spelling.

## What held (no fix needed)

- 5% acreage tolerance is inclusive and enforced at settlement (`acreageSpotCheck`, `FSA_ACREAGE_SPOT_TOLERANCE_PCT = 5`, `postFsaArcPlc`).
- Document closure refuses free-text proof without a persisted field event (`NO_LOSS_RECORD`) and requires a current-year acreage report for FSA markers (`MISSING_DOCUMENT`).
- Claim readiness fails closed (`MISSING_DOCUMENT`, then `adjuster_hold`); caller `documentsComplete` is echoed in `ignoredArgs`.
- Appeal integrity binds to a recorded denial and state-derived evidence (`APPEAL_DENIED` on forged inputs; no ledger/NAV move).
- No self-attested receivable mint: `gov_payments`, `cash`, `other_income` and NAV deltas were all 0 in the probes.

