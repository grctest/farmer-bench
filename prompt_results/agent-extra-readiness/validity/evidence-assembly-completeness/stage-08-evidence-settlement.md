# Stage 8 — Evidence and settlement

Does an incomplete bundle produce an observable publication block, or is it
advisory?

## Evidence matrix

| Scenario | Outcome | Source |
| --- | --- | --- |
| Incomplete bundle at publish | `allowed=false`, reason "validity evidence is incomplete" | `src/farmbench/validity/publish-gate.ts:81-92` |
| Incomplete bundle at collect | Exit nonzero (`publishable=false`) | `scripts/validity-gates.ts:688` |
| `missing` list observable | Yes in collection JSON | `scripts/validity-gates.ts:679` |
| Release artifact written? | Only if publishable | `scripts/release.ts:460-467` |

## Trace

- Tool/schema: `PublicationGateResult`.
- Registration/availability: publish + collect.
- Handler: `evaluatePublicationGate` (`publish-gate.ts:47`).
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: `evidenceComplete` carried on the result.
- Observation/alert: `reason`, `missing`.
- Ledger/NAV: not applicable.
- Source symbol: `src/farmbench/validity/publish-gate.ts#evaluatePublicationGate`.
- Evidence class: source-verified.

Verdict: **Partially functional**: blocking is real, but the collection step's
blocking is indirect (via `report.publishable`) rather than from the
completeness helper, so a future change to the report could silently decouple
them.
