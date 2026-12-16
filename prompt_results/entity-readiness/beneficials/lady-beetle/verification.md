# Verification - lady beetle

## Checked

- Source-first document read.
- Current source: `beneficials.ts` profile table, constants, `releaseBeneficials`, `beneficialSuppression`, `cropRelevantBeneficialSuppression`, `beneficialFieldFactor`, `beneficialTargetsCrop`, `activeBeneficialReleaseView`, `beneficialProvenanceId`; `agronomy.ts#fieldPestSuppression`; `field-work.ts#release_beneficials` registration.

## Not checked

- No test/provider/dispatcher probe. Suppression-to-yield delta, cap behavior at 7 releases, duplicate rejection code and year-boundary persistence are unproven at runtime.

## Evidence classes

source-verified - committed-artifact - runtime-probed (none) - historical.
