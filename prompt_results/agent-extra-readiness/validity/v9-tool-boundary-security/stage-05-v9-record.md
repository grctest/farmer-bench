# Stage 5 — V9 record

Is `capabilityEnforcementReport` built from measured inputs or a bare boolean?

## Evidence matrix

| Question | Answer | Source |
| --- | --- | --- |
| Does a supplied `declaredToolsOnly: true` boolean win? | **No** — the input boolean is ignored; `declaredToolsOnly` is `measured?.declaredToolsOnly ?? false` | `src/farmbench/validity/capabilities.ts:335` |
| Measured only when both lists are arrays | Yes | `src/farmbench/validity/capabilities.ts:328-334` |
| `pass` composition | `declaredToolsOnly && forbiddenCapabilities.length === 0 && exposedSecrets.length === 0` | `src/farmbench/validity/capabilities.ts:340-343` |
| Forbidden capabilities | From the three-probe `capabilityMatrix()` | `src/farmbench/validity/capabilities.ts:319-323` |
| `--self-check` capabilities field | Rebuilt from collected `evidence.v9` (already measured), not a caller boolean | `scripts/validity-gates.ts:366-375` |

## Trace

- Tool/schema: `CapabilityEnforcementReport`.
- Registration/availability: called from `production-verifiers.ts`,
  `evidence.ts`, `publish-gate.ts` (authority fallback) and preflight.
- Handler: `capabilityEnforcementReport` (`capabilities.ts:305`).
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: advisory `authorityLiveness`,
  `architectureGateEvidence`, `errataGateEvidence` are attached but do **not**
  affect `pass` (`capabilities.ts:344-353`).
- Observation/alert: `pass` feeds V9 and preflight.
- Ledger/NAV: not applicable.
- Source symbol: `src/farmbench/validity/capabilities.ts#capabilityEnforcementReport`.
- Evidence class: source-verified.

Verdict: **Fully functional**. The suspected "stub boolean bypass" is not
present in the current code: a boolean cannot make the record pass without a
clean measured boundary. The advisory fields are documented as advisory in
`lat.md/validity.md#Authority evidence`.
