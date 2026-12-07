# Stage 4 — Completeness check

Does `validityEvidenceComplete` require both all mandatory sections and all
passing?

## Evidence matrix

| Question | Answer | Source |
| --- | --- | --- |
| Requires publishable report? | Yes (`if (!report.publishable) return false`) | `src/farmbench/validity/evidence.ts:379-380` |
| Requires all mandatory sections? | Yes by default (`requireAllGates = true`) | `src/farmbench/validity/evidence.ts:378,381-382` |
| Legacy nine-result mode? | `requireAllGates:false` → `results.length >= 9` | `src/farmbench/validity/evidence.ts:381` |
| Live caller | `evaluatePublicationGate` | `src/farmbench/validity/publish-gate.ts:68-71` |
| Consumed by decision? | Yes: part of `allowed` | `src/farmbench/validity/publish-gate.ts:76-80` |

## Trace

- Tool/schema: `ValidityEvidence` + `ValidityVerifiers`.
- Registration/availability: publish path.
- Handler: `validityEvidenceComplete` (`evidence.ts:374`).
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: uses verifiers so completeness is not self-attested.
- Observation/alert: `evidenceComplete` on `PublicationGateResult`.
- Ledger/NAV: not applicable.
- Source symbol: `src/farmbench/validity/evidence.ts#validityEvidenceComplete`.
- Evidence class: source-verified.

Verdict: **Fully functional** for the default profile. (V10–V12 are intentionally not mandatory; strict profile handles them.)
