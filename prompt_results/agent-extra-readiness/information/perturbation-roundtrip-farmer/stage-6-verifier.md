# Stage 6 — Verifier

Does an independent verifier recompute roots and fail closed on a canonical mismatch between profiles?

## Evidence matrix

| Check | Evidence | Class |
| --- | --- | --- |
| Optional parity verifier declared | `verifyProfileParity` `src/farmbench/validity/gates.ts:107-110` | source-verified |
| Optional hard requirement flag | `requireProfileParity` `src/farmbench/validity/gates.ts:124` | source-verified |
| V12 passes hashes to the verifier | `src/farmbench/validity/gates.ts:540-551`, `:611-651` (`:643`) | source-verified |
| Missing verifier fails when a profile is supplied | `gates.ts:636-638` | source-verified |
| Production verifiers omit it | `createProductionVerifiers` returns no `verifyProfileParity`/`requireProfileParity` (`src/farmbench/validity/production-verifiers.ts:97-113`) | source-verified |
| No profile means no requirement | `requireProfileParity=false` default `gates.ts:617`, `:632` | source-verified |

## Trace

- Tool/schema: validity gate V12.
- Registration/availability: `evaluateValidityGates` (`src/farmbench/validity/gates.ts:540-551`).
- Handler: `evaluateDisclosure`.
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: gate evidence only.
- Observation/alert: gate evidence string `profileParity=...` (`:649`).
- Ledger/NAV: no.
- Source symbol: `src/farmbench/validity/gates.ts#evaluateDisclosure`.
- Evidence class: source-verified.

## Result

Partially functional. The check is correct but inert by default: unless a caller supplies `disclosure.profile` *and* a parity verifier, the baseline-vs-renamed canonical comparison never runs. See F-12-01.
