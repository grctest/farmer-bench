# Stage: verifiers and capabilities

Whether an absent verifier fails closed with a named gate.

## Evidence matrix

| Concern | Tool/schema | Registration/availability | Handler | Engine mutation | Scheduler/Night caller | Persisted state/invariants | Observation/alert | Ledger/NAV | Source symbol (file:line) | Evidence class |
|---|---|---|---|---|---|---|---|---|---|---|
| Verifier set | verifier input | `createProductionVerifiers` | `validityReleaseReport` | none | none | none | V1/V3/V13 evidence strings | none | `src/farmbench/validity/production-verifiers.ts`; `publish-gate.ts:63-92` | source-verified |
| Capability report | tool lists/secrets | n/a | `capabilityEnforcementReport` | none | none | none | `pass` | none | `src/farmbench/validity/capabilities.ts:305-354` | source-verified |
| Declared-tool boundary | names | n/a | `measureToolBoundary` | none | none | none | undeclared/missing | none | `capabilities.ts:283-296` | source-verified |
| Named reason | n/a | n/a | `evaluatePublicationGate` | none | none | none | `reason` string names failed gates | none | `publish-gate.ts:76-92` | source-verified |

## Trace

- `evaluatePublicationGate` requires `report.publishable && verifiersSatisfied && evidenceComplete`
  (`publish-gate.ts:76-80`) and reports the failing gate ids in `reason`
  (`publish-gate.ts:81-85`), so an absent verifier yields `publishable:false`
  with a named gate rather than a generic refusal.
- `capabilityEnforcementReport` sets `declaredToolsOnly = false` when the
  declared/exposed tool lists are absent (`capabilities.ts:328-335`) and
  `pass` requires it, so missing boundary evidence fails closed.

## Conclusion

Fully functional. Absent verifiers or capability evidence cannot pass.
