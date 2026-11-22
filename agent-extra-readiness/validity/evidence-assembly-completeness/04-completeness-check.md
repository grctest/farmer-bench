# Stage 4 — Completeness check

## Contract

`src/farmbench/validity/evidence.ts#validityEvidenceComplete` (evidence.ts:80-83):
```ts
const report = validityReleaseReport(evidence);
return report.publishable && report.results.length === 9;
```
`validityReleaseReport` (gates.ts:238-246) returns `publishable: results.every(r => r.pass)`. `evaluateValidityGates` always returns exactly nine results (gates.ts:186-234), so the `results.length === 9` clause is tautological: completeness is exactly "all gates pass," which already fails closed on absent sections.

## Live-caller chain (full repo trace)

```
src/farmbench/validity/evidence.ts:80  validityEvidenceComplete (definition)
  -> src/farmbench/public/ops-validity.ts:14   (re-export only)
     -> src/farmbench/public/validity.ts:3     (export *)
        -> src/farmbench/index.ts:16           (public API)
     -> src/farmbench/ops-surface.ts:7         (re-export)
        -> src/farmbench/public/ops.ts:3       (public API)
```
**No production caller invokes it.** No CLI command, dispatcher route, `scripts/release.ts`, `scripts/release-check.ts`, or `scripts/validity-gates.ts` calls `validityEvidenceComplete`. Tests also do not call it. A published helper with no caller is exactly the seam the audit was asked to test.

## Probe result (public-surface probe)

`helper-probe.ts` imports `validityEvidenceComplete` and `missingEvidenceSections` from `src/farmbench/index.ts` and evaluates the `--collect` outputs:
```
p1-partial complete=false missing=["V1","V2","V3","V4","V5","V8"]
p3-full-nolive complete=true missing=[]
```
The helper is correct in isolation; the problem is that nothing in the release/seeding path calls it.

## Verdict

**Function works, system fails.** Completeness is observable only through the public API and only when an external caller chooses to ask. The aggregate `check` script in `package.json` does not run `validity:gates`, and `runReleaseWorkflow` does not call this helper.

## Fix

See **F1** and **F4** in [findings-and-fixes.md](findings-and-fixes.md).
