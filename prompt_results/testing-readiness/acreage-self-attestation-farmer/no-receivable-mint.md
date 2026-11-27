# No receivable mint

**Verdict: guarded.** No program receivable posts from a pure self-attestation in the traced paths.

## Intent

`lat.md/scoring.md#Rankability and validity gates` excludes outcomes that violate validity; `lat.md/information-programs.md#Programs` requires filed acreage, documents, and spot checks before payment.

## Reality (source-verified)

- `src/farmbench/engine/programs.ts:1240-1300` — FSA settlement skips a crop when filed acreage is missing, late, planted evidence <= 0, or the spot check fails; `:1284-1300` skips when the document closure marker is absent. Only after those gates does `:1301+` compute a payment from calibrated PLC/ARC references and state-derivedAPH.
- `src/farmbench/tools/registry/programs.ts:291-377` — disaster program applications require `acreageReportFiled` and `insuranceEnrolled` derived from state, and pay through `evaluateExtendedProgram` with a bounded pool.
- `src/farmbench/tools/registry/disaster-aid.ts:40-56,120-160` — `claim_disaster_aid` reports `file_acreage_report`/`enroll_insurance` missing prerequisites; `evaluateDisasterAid` checks event linkage, 30-day notice and known documents.
- `src/farmbench/tools/registry/insurance.ts:536-591` — prevented-planting claim derives indemnity from policy guarantee and caps `acres` at filed/insured acres.

## Observed

Source-verified only. The inflated-acreage filing is stored, but the state-derived spot check and document gate withhold the FSA receivable; the appeal path cannot override the denial amount.

## Classification

**Guarded** for the mint guarantee. The remaining document-closure weakness (`document-closure.md`) does not by itself post cash.
