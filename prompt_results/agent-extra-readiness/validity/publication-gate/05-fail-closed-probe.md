# 05 — Fail-closed probe

## Question

With a null verifier result, does the gate fail closed or silently pass?

## Suspected seam vs result

The prompt suspected `validityReleaseReport` evaluated without verifiers. In the current tree the seam is **not** present:

- `ValidityVerifiers` ([gates.ts:145](/workspace/farmer-bench/src/farmbench/validity/gates.ts:145)) documents every hook as optional, but each gate treats a missing/null hook as a failure.
- `validityReleaseReport(evidence, verifiers)` requires `verifiers` ([gates.ts:702](/workspace/farmer-bench/src/farmbench/validity/gates.ts:702)); it does not default to `{}`.
- `evaluateFairness` requires `fairnessVerified` ([gates.ts:813](/workspace/farmer-bench/src/farmbench/validity/gates.ts:813)); `evaluateArchives` returns a failure for `verifyArchive === undefined` or `verified === null` ([gates.ts:997](/workspace/farmer-bench/src/farmbench/validity/gates.ts:997)); `evaluateReference`/`evaluateExploits`/`evaluateDominance`/`evaluateSecurity`/`evaluateCoverage` recompute similarly.

## Runtime probe

`bun /tmp/pubgate/probe-failclosed.ts` built an evidence object whose verifier-backed gates would pass, then removed or nulled one hook at a time:

```json
[
  {"label":"full verifiers","failing":["V2","V4","V8"]},
  {"label":"verifyArchive omitted","failing":["V2","V3","V4","V8"]},
  {"label":"verifyArchive -> null","failing":["V2","V3","V4","V8"]},
  {"label":"verifyFairness omitted","failing":["V1","V2","V4","V8"]},
  {"label":"verifyFairness -> null","failing":["V1","V2","V4","V8"]}
]
publishable with {}: false
```

(V2/V4 were absent from the fixture and V8 had no metrics; the delta is what matters: omitting/null-ing a verifier flips exactly its gate to fail.)

The wider no-verifier run (`bun /tmp/pubgate/probe-gates.ts`, `{}` verifiers) failed V1, V3, V5, V6, V7, V9 and V13 with `verifier missing`, and `validityReleaseReport(evidence, {}).publishable` was `false`.

## Real CLI evidence

`farmbench publish --evidence /tmp/pubgate/evidence.json --profile default` returned exit 1 with:

```
gates failed: V1,V3,V5,V8,V13,V10,V11
```

The `verifierResults` block showed `seasonSeedCommitment: null`, `archiveRoots: {}`, `executedCoverage: null`, `nightly: null`, `fairness: null` — all consumed by the gates and all failing closed.

## What is still weak

- `evaluateValidityGates` has a default `inputVerifiers: ValidityVerifiers = {}` ([gates.ts:568](/workspace/farmer-bench/src/farmbench/validity/gates.ts:568)). Internal callers all fail closed, but the default makes it easy for a new caller to omit verifiers silently; consider making the parameter required like `validityReleaseReport`.
- `evaluateNightly` and `evaluateDisclosure` only run when their evidence section is supplied, so a caller that omits the section entirely loses the failure (the strict-profile requirement still denies publication).

## Status

- Evidence class: `runtime-probed` (seed-independent gate fixture) + `source-verified`
- Outcome: fail-closed confirmed; no advisory pass

