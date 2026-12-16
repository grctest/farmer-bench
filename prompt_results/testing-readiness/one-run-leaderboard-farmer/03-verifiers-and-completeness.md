# Verifiers and evidence completeness

## What the design promises

- `lat.md/validity.md#Independent verifiers`: V1, V3, V9 and V13 fail closed without verifiers; a missing verifier result fails closed.
- `lat.md/validity-evidence.md#Automated evidence assembly`: completeness requires a publishable report with every mandatory gate id present by default.

## What the code does (source-verified)

- `src/farmbench/validity/gates.ts#validityReleaseReport` sets `publishable = results.every(pass)`; verifiers are optional in the type but gates fail when the recomputation is `null`.
- `src/farmbench/validity/evidence.ts#validityEvidenceComplete(evidence, options)` requires a publishable report and, with `requireAllGates` (default true), that `missingMandatoryGateIds` is empty. `MANDATORY_GATE_IDS` is V1-V9 plus V13 - V10, V11 and V12 are not mandatory.
- `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate` computes `allowed = report.publishable && verifiersSatisfied && evidenceComplete && !strictProfileFailed`, and always injects a `v10` section (`rankedAttemptCount` from `--board`, else the evidence's own value, else 0). So on this path V10 is always evaluated, and a one-run board yields 0 and blocks.
- **Gap:** when `--board` is omitted, `evidenceFromInput` trusts `input.rankedAttemptCount` from the (operator-written) evidence JSON. `ValidityVerifiers` has no V10 verifier (`production-verifiers.ts` supplies V1/V3/V6/V7/V9/V11/V13 hooks). A hand-written `"rankedAttemptCount": 5` therefore passes V10 without any board or manifest backing it.

## Verdict

The fail-closed verifier rule holds for V1/V3 and the mandatory set, but V10's count is self-attested unless a board is supplied. Fix: require `--board` on publication paths (or recompute the count from season manifests) and add a V10 verifier that re-derives it.
