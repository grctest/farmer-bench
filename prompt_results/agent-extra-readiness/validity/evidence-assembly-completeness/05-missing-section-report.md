# Stage 5 - Missing-section report

## Does `missingEvidenceSections` return the specific gate ids that failed?

**Yes (source-verified).** evidence.ts:429-436:

```ts
return validityReleaseReport(evidence, verifiers)
  .results.filter((result) => !result.pass)
  .map((result) => result.id);
```

It returns every failing id, including conditional ones that were emitted (e.g.
V10 when supplied and small, V11 when nightly evidence exists) and mandatory
ones rendered as missing.

## Is the gap report consumed by a blocking decision?

- `scripts/validity-gates.ts#runCollection` writes it as `missing` in the
  collection artifact (697) and in the printed JSON. The exit code depends on
  `publishable`, not on `missing` directly - but `publishable` false implies at
  least one failing id, so they agree.
- `scripts/release.ts#writeReleaseJson` copies `collection['missing']` into
  `dist/release.json` (499-503) without a separate check.
- `farmbench publish` does not print `missingEvidenceSections`; it prints the
  full report and the `evidenceComplete` boolean.

## Assessment

The report is specific and machine-readable. Its only direct consumer is the
collection artifact; blocking is via the aggregate verdict.
