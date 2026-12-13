# Stage 7 — Fairness bundle

Does the stance label and separability verdict land in published fairness evidence?

## What is wired

- `ResultProvenance.stance` is part of the sealed result record
  (`runner/results.ts:203-205`, `551`, `578`), so the label is auditable per run.
- The V1 fairness gate takes `FairnessModelEvidence.stance` and requires it to be present
  and identical across models (`validity/gates.md`/`validity/gates.ts:51-64`, `676`,
  `691-694`), and `assertFairnessSettings` throws when models diverge
  (`validity/disclosure.ts:225-256`).
- `ValidityEvidence.stanceSeparability` is an optional section of the fairness gate input
  (`validity/gates.ts:244`, `477`; `validity/evidence.ts:95`, `151-153`).

## What is not wired

- **No producer.** Nothing in `src` computes a `StanceSeparabilityReport` and feeds it
  into `buildValidityEvidence`; the only assembly point is
  `validity/publish-gate.ts:156`, which takes a caller-supplied
  `ValidityEvidenceInput`. `public/ops-runner.ts` merely re-exports the builder
  (lines 10-17) - it assembles no bundle.
- **Absence passes.** `evaluateFairness` treats `stanceSeparability === undefined` as
  `stanceSeparable = true` (`validity/gates.ts:722-727`), so the published V1 gate can pass
  with the verdict "not supplied" even though `lat.md/design-decisions.md#Evidence over
  claims` says a missing evidence section fails closed.
- **The stance label gates equality, not separability.** The gate's model check requires all
  models to share one stance, which is correct for comparability but means the fairness
  bundle never contains two stances to separate.
- A verifier *can* read both values if an operator supplies the report (the schema and gate
  are public), but the default repository pipeline does not produce them.

## Fix direction

Have the season orchestration compute the separability report from stance-labelled attempt
conduct profiles, attach it to `ValidityEvidence.stanceSeparability`, and make an absent
report fail V1 (or record `not supplied` as a warning, not a pass). Add an end-to-end test
that a supplied non-separable report fails the gate.

**Runtime not re-probed.**
