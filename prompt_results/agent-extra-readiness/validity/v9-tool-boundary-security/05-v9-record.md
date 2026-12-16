# Stage 5 - V9 record

## Is `capabilityEnforcementReport` built from measured inputs or a bare boolean?

**From measured inputs for the boundary; from caller-supplied lists for
secrets (source-verified).**

```ts
const measured = Array.isArray(input.declaredTools) && Array.isArray(input.exposedTools)
  ? measureToolBoundary({declaredTools, exposedTools})
  : null;
const declaredToolsOnly = measured?.declaredToolsOnly ?? false;
...
pass: declaredToolsOnly && forbiddenCapabilities.length === 0 && exposedSecrets.length === 0
```

(capabilities.ts:346-361). There is no boolean fallback: if either list is
absent, `declaredToolsOnly` is false and V9 fails.

## Stub probe

Supply a V9 evidence record `{declaredToolsOnly:true, forbiddenCapabilities:[],
exposedSecrets:[]}` while a real secret sits in a public payload that the
release never scans:

- `evaluateSecurity` recomputes via `verifySecurity` (production verifier) -
  the recomputed report is also clean, because the secret list is empty
  (gates.ts:1012-1023).
- V9 passes.

So a stub is rejected only along the dimensions that are actually measured
(boundary, capability matrix). A secret is caught only if the operator hands
the value in.

## Advisory fields

`authorityLiveness`, `architectureGateEvidence` and `errataGateEvidence` ride
on the record but do not affect `pass` (capabilities.ts:354-371;
`lat.md/validity.md#Authority evidence`).
