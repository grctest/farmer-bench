# Stage 7 — Gate evaluation

Does V9 fail closed on forbidden capabilities, exposed secrets, or missing
declared-tool evidence?

## Evidence matrix

| Condition | Result | Source |
| --- | --- | --- |
| `declaredToolsOnly !== true` | fails (`clean` false) | `src/farmbench/validity/gates.ts:942-948` |
| any forbidden capability | fails | `src/farmbench/validity/gates.ts:944` |
| any exposed secret | fails | `src/farmbench/validity/gates.ts:945` |
| verifier missing / null | fails (`verified` false → `pass` false) | `src/farmbench/validity/gates.ts:946-948` |
| v9 section absent | `missing()` → pass false | `src/farmbench/validity/gates.ts:518-523,1000` |

## Trace

- Tool/schema: `SecurityGateEvidence`.
- Registration/availability: V9 always emitted.
- Handler: `evaluateSecurity` (`gates.ts:930`).
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: V9 requires both the claimed evidence and an
  independently recomputed `verifySecurity()` result.
- Observation/alert: gate result text includes `verified=... (verifier ...)`.
- Ledger/NAV: not applicable.
- Source symbol: `src/farmbench/validity/gates.ts#evaluateSecurity`.
- Evidence class: source-verified.

Note: the verifier is checked for *cleanliness*, not equality to the claimed
record. A forged claim of "clean" therefore passes only if the recomputation is
also clean; a claimed breach can never be hidden. The residual gap is that the
recomputation inherits the secret-scan gap in stage 4.

Verdict: **Fully functional**.
