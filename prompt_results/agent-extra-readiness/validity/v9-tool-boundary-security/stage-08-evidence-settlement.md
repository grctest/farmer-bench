# Stage 8 — Evidence and settlement

Does a stub V9 record get rejected and a real boundary breach block release?

## Evidence matrix

| Scenario | Outcome | Source |
| --- | --- | --- |
| Stub `v9` with `declaredToolsOnly:true`, real boundary broken | Verifier recomputes `declaredToolsOnly:false` → `verified` false → V9 fails | `src/farmbench/validity/gates.ts:946-948`, `production-verifiers.ts:108` |
| Stub `v9` clean, real boundary clean, **no secrets supplied** | Passes (secret scan blind) | `src/farmbench/validity/capabilities.ts:324-327` |
| Boundary breach blocks publication | Yes: `productionVerifiersSatisfied` requires `security.pass === true` for v9 | `src/farmbench/validity/production-verifiers.ts:187-189` |
| Evidence file → publish | `evaluatePublicationGate` requires `report.publishable` and verifiers | `src/farmbench/validity/publish-gate.ts:66-80` |
| Release runs validity collect then publish | Yes | `scripts/release.ts:140-169` |

## Trace

- Tool/schema: `ValidityEvidence.v9` + `ProductionVerifierResults.security`.
- Registration/availability: release `validity-gates --collect` and
  `farmbench publish`.
- Handler: `validityReleaseReport` + `productionVerifiersSatisfied`.
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: publishable only when every gate passes and all
  verifier results are non-null/matching.
- Observation/alert: `blockedBy` on the first nonzero release step
  (`scripts/release.ts:294-297`).
- Ledger/NAV: not applicable.
- Source symbol: `src/farmbench/validity/production-verifiers.ts#productionVerifiersSatisfied`.
- Evidence class: source-verified (no dispatcher probe authorized).

Verdict: **Partially functional**. A real boundary breach does block release,
but a leaked credential is invisible because no secrets reach the scan.
