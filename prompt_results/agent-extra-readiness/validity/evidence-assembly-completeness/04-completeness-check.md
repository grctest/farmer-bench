# Stage 4 - Completeness check

## Does `validityEvidenceComplete` require all mandatory sections and all passing?

**Yes (source-verified).** evidence.ts:417-426:

```ts
const { requireAllGates = true, ...verifiers } = options;
const report = validityReleaseReport(evidence, verifiers);
if (!report.publishable) return false;
if (!requireAllGates) return report.results.length >= 9;
return missingMandatoryGateIds(presentGateIds(evidence)).length === 0;
```

- `report.publishable` is every *returned* gate passing. V1-V9/V13 are always returned; V10-V12 only if present.
- `presentGateIds` (397-414) maps evidence fields to ids, so completeness requires V1-V9 and V13 to be literally present (not only passing by construction).
- `requireAllGates: false` restores the legacy length>=9 check.

## Live callers

Only `src/farmbench/validity/publish-gate.ts:69` (inside
`evaluatePublicationGate`). `scripts/validity-gates.ts` does not call it - the
collection step uses `report.publishable && verifiersSatisfied &&
performanceParity.pass` (684-685) instead.

## Consequence

Two policies:

- publish: mandatory presence (V1-V9, V13) + all returned gates pass +
  verifiers + strict-profile check if requested.
- collect: all returned gates pass + verifiers + performance. V10-V12 may be
  absent.

So a collection can be `publishable` without V10 while `farmbench publish`
would add V10 (default 0) and refuse.
