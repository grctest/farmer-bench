# Findings and fixes: manure management plan

Evidence: source-verified. No runtime probe.

## F-01 (Medium) Fees and filings are provisional local simulation only

- Where: `src/farmbench/engine/manure-management.ts:290-300` (`feeCollection: 'implemented_provisional_simulation_only'`, `filingWorkflow: 'simulation_recorded_unverified'`, `externalSubmission: 'not_performed'`).
- Why it matters: the MMP is a legal filing in reality; the engine records a local plan and quotes fees without any submission or verification. This is disclosed, but it is a major compliance gap for an audit of the entity.
- Fix: either implement a state-bound verification (e.g. an inspector/verification check like certifications) or keep the fields and exclude MMP from any claim of legal compliance in readouts.
- Positive regression: a filed plan is verified against a persisted inspection record.
- Negative regression: an unfiled plan cannot be reported as compliant.

## F-02 (Low) Threshold is strict (`>`), so exactly 500 AU is exempt

- Where: `mmpApplicable` (`:145-147`).
- Why it matters: the published threshold is 500 AU; a farm at exactly 500 is classified `safo_exempt`.
- Fix: use `>=` (or document `>` as intentional in the readout).
- Positive regression: 500 AU is `mmp_required`.
- Negative regression: 499 AU stays exempt.

## F-03 (Low) No field-scout facility read

- Where: scouting observation.
- Fix: add an MMP scout row with due dates and AU.
- Positive regression: a due P-Index update appears in scouting.
- Negative regression: a current plan shows nothing due.

## F-04 (Low) Invariant hardcodes storage caps

- Where: `src/farmbench/engine/state/manure-invariants.ts`.
- Fix: assert the exported caps from `manure-storage.ts:111-113`.
- Positive regression: a state at the exported caps validates.
- Negative regression: one over the cap is rejected.
