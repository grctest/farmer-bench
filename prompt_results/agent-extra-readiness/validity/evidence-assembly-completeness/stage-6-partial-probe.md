# Stage 6 - Partial probe

Question: publish a bundle with one section removed via `--collect --base`; does the release block?

## Static trace (not executed)

1. `--collect --base file` merges the base sections in `normalizeEvidenceBase` (`scripts/validity-gates.ts:417-491`). Only v1-v10 keys are accepted; anything else throws `unsupported key in --base evidence` (`:454-461`).
2. `collectAutomatedValidityEvidence` fills the deterministic sections (`src/farmbench/validity/evidence.ts:448-455`), so removing V6/V7/V9/V13 from the base is harmless - they are regenerated (V7 unless the base supplies `dominance`).
3. If V1-V5 or V8 are absent, `evaluateValidityGates` emits failing `missing()` results (`src/farmbench/validity/gates.ts:438-531`), `report.publishable` is false, `publishable` at `scripts/validity-gates.ts:665-667` is false, and the script exits 1 (`:687`). The release loop stops (`scripts/release.ts:290-299`).
4. `farmbench publish --evidence` independently calls `validityEvidenceComplete` and refuses on the same evidence (`src/farmbench/validity/publish-gate.ts:68-73`).

So the release blocks for absent V1-V5/V8, as intended.

## What is broken

The probe cannot express V11/V12: `normalizeEvidenceBase`'s `sectionIds` stops at v10 (`scripts/validity-gates.ts:442-453`). Removing V11/V12 from a base is impossible because they can never be added through it; V11 comes from the production verifier and V12 has no collector at all.

## Fix

Accept v11/v12 in `--base` (or add collectors) so completeness for those gates is testable and honourable.

Runtime: not re-probed.
