# Stage 3 - Verifier wiring

Independent verifiers must actually be constructed and injected into the release path, not left null.

## What the loop expects

`createProductionVerifiers` builds seed-commitment, archive, rules/scoring, security and coverage verifiers from operator inputs; `evaluatePublicationGate` passes them to `validityReleaseReport`.

## Evidence matrix

| Stage gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `createProductionVerifiers` exported (`src/farmbench/validity/production-verifiers.ts:65`). |
| Reachable | Pass | Called by `evaluatePublicationGate` (`publish-gate.ts:63`) and `validity-gates.ts` (`141-144`, `376-379`, `662-665`). |
| Executed | Partial | Verifier functions are built, but `seasonSeedCommitment` is `null` unless a seed is supplied and archive roots are empty unless `--archive-dir` is supplied (`production-verifiers.ts:68-105`, `147-158`). |
| Effective | Partial | Gates correctly fail closed on those nulls, but the release command supplies no seed/archive dirs (`scripts/release.ts:158-169`). |
| Observable/recoverable | Pass | `ProductionVerifierResults` exposes each observed result (`production-verifiers.ts:43-53`). |
| Settled/durable | Pass | Results are returned to the caller, never written as secrets. |
| Repeatable/economical | Pass | Deterministic recomputation. |

## Per-stage trace

- Tool/schema: `createProductionVerifiers(input)`, `productionVerifiersSatisfied(evidence, production)`.
- Registration/availability: imported by `publish-gate.ts` and `validity-gates.ts`.
- Handler: `evaluatePublicationGate` (`publish-gate.ts:47`).
- Engine mutation: none.
- Scheduler/Night caller: nightly verifier runs `collectVerifiedNightlyEvidence` (`production-verifiers.ts:94-96`).
- Persisted state/invariants: archive roots recomputed via `verifyRunArchiveManifest` (`production-verifiers.ts:152-156`).
- Observation/alert: `verifierResults` in `PublicationGateResult` (`publish-gate.ts:109`).
- Ledger/NAV: V5 reference policy is not recomputed by any verifier.

## Verdict

Partially functional. The verifier factory is real and injected on the library path, but the release workflow never provides the operator seed or archive directories, so V1/V3 verification is impossible there (F-01-01).
