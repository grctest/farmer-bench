# Stage 3 — Boundary measurement

Does `measureToolBoundary` compare declared against exposed tools and detect an
undeclared tool?

## Evidence matrix

| Question | Answer | Source |
| --- | --- | --- |
| Computes set difference? | Yes: `undeclared` = exposed − declared, `missing` = declared − exposed, both sorted | `src/farmbench/validity/capabilities.ts:283-296` |
| `declaredToolsOnly` hardcoded? | No: `undeclared.length === 0 && missing.length === 0` | `src/farmbench/validity/capabilities.ts:292` |
| Live callers | `capabilityEnforcementReport` (production path) and `aggregatePreflightChecks` | `src/farmbench/validity/capabilities.ts:330`, `:245` |
| Used in publication path? | Yes: `production-verifiers.ts` → `verifySecurity` → `evaluateSecurity` | `src/farmbench/validity/production-verifiers.ts:82-89,108` |

## Trace

- Tool/schema: consumes the two registry name lists.
- Registration/availability: reachable from `createProductionVerifiers`
  (release), the automated collector, and preflight.
- Handler: `measureToolBoundary` (`capabilities.ts:283`).
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: returns `{ declaredToolsOnly, undeclared, missing }`.
- Observation/alert: an undeclared tool would set `declaredToolsOnly=false`,
  which propagates into `CapabilityEnforcementReport.pass` (`:340-343`) and
  then fails V9 (`gates.ts:943-948`).
- Ledger/NAV: not applicable.
- Source symbol: `src/farmbench/validity/capabilities.ts#measureToolBoundary`.
- Evidence class: source-verified.

Verdict: **Fully functional**. The measurement is real and the boolean is
derived, not supplied.
