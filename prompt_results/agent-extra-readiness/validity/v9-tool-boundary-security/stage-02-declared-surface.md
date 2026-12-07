# Stage 2 — Declared surface

Enumerate the real declared/exposed tool lists.

## Evidence matrix

| Question | Answer | Source |
| --- | --- | --- |
| Declared list source | `providerVisibleTools()` names | `src/farmbench/validity/evidence.ts:444`, `src/farmbench/validity/production-verifiers.ts:83` |
| Exposed list source | `exportToolSchemas()` names | `src/farmbench/validity/evidence.ts:445`, `src/farmbench/validity/production-verifiers.ts:84` |
| Registry provides both | Yes (imported from `../tools/registry.ts`) | `src/farmbench/validity/capabilities.ts:4-8` |

## Trace

- Tool/schema: `providerVisibleTools`, `exportToolSchemas` are the two
  registry views that define declared vs exposed.
- Registration/availability: both are consumed wherever V9 evidence is
  produced: the automated collector (`evidence.ts:444-445`), the production
  verifier (`production-verifiers.ts:83-84`) and the preflight aggregator
  (`capabilities.ts:245-246`).
- Handler / engine mutation / scheduler: not applicable (read-only registry
  views).
- Persisted state/invariants: the lists are passed as arguments, never
  persisted as a boolean.
- Observation/alert: the lists become `ToolBoundaryMeasurement`
  (`undeclared`, `missing`).
- Ledger/NAV: not applicable.
- Source symbol: `src/farmbench/validity/evidence.ts:444`.
- Evidence class: source-verified.

Verdict: **Fully functional**.
