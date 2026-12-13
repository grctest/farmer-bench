# Findings and fixes - evidence assembly completeness

Verdict: **Conditional pass** (lens: an evidence bundle is complete only when every section is present and release paths honor that completeness). Source-only audit; runtime not re-probed.

## Medium

### M-1 `--base` can substitute for the live V7 dominance sweep, and V7 has no verifier

- Evidence: `collectAutomatedValidityEvidence` uses `dominance: base.dominance ?? collectDominanceEvidence()` (`src/farmbench/validity/evidence.ts:448-455`); `normalizeEvidenceBase` feeds base v7 into `input.dominance` (`scripts/validity-gates.ts:466-490`). V7 is evaluated from declared numbers with no verifier (`src/farmbench/validity/gates.ts:516-520`, `:889-898`).
- Impact: a base evidence file can claim a four-seed sweep without one being run; V6/V9/V13 are protected by verifiers, V7 is not.
- Fix: ignore `base.dominance` in collection, or add `verifyDominance` to `ValidityVerifiers` and `production-verifiers.ts`.

### M-2 `--base` cannot carry V11/V12, so disclosure completeness is untestable and unhonourable

- Evidence: `normalizeEvidenceBase` accepts only v1-v10 (`scripts/validity-gates.ts:442-453`); v11/v12 are rejected as unsupported. V12 has no collector anywhere in `scripts/` (see `../v9-tool-boundary-security/stage-6-seed-disclosure.md`).
- Impact: a disclosure section can never appear in a collected artifact, and strict-profile completeness can never be exercised through `--collect`.
- Fix: accept v11/v12 in the base merge (and add a disclosure collector).

## Low

### L-1 Two implementations of the completeness policy

- Evidence: `validityEvidenceComplete` (`src/farmbench/validity/evidence.ts:374-383`) is called only by `src/farmbench/validity/publish-gate.ts:68`; `runCollection` computes `publishable` directly (`scripts/validity-gates.ts:665-667`).
- Fix: call the helper in `runCollection`.

### L-2 `--strict` is not parsed, so the strict profile is unreachable

- Evidence: `evaluatePublicationGate` takes `profile: 'default' | 'strict' = 'default'` (`src/farmbench/validity/publish-gate.ts:50`); no code reads a `--strict` argument, and the release publish step passes none (`scripts/release.ts:159-170`).
- Fix: parse `--strict` and use it in the release step.

## Info

### I-1 Absent sections are omitted, not defaulted

`buildValidityEvidence` (`src/farmbench/validity/evidence.ts:109-178`) emits each section only when supplied, and `evaluateValidityGates` maps each absent mandatory section to `missing()` (`src/farmbench/validity/gates.ts:438-531`, `:1000-1002`).

### I-2 The docs' "nine sections" is stale

The mandatory set is V1-V9 plus V13 (`src/farmbench/validity/gates.ts:287-298`); the legacy nine-result check survives only under `requireAllGates: false` (`src/farmbench/validity/evidence.ts:380-382`).
