# Stage 8 — Evidence and settlement

Does the named probe show the renamed run settling to the same canonical state, or a silently different one?

## Evidence matrix

| Check | Evidence | Class |
| --- | --- | --- |
| Parity evidence is optional | `src/farmbench/validity/evidence.ts` disclosure section; `gates.ts:540-551` | source-verified |
| No production parity verifier | `src/farmbench/validity/production-verifiers.ts:97-113` | source-verified |
| Reads must report canonical state | `get_field_status`, `get_work_orders`, `get_observation` read canonical state (not perturbed names) | source-verified |
| Perturbed name never stored in state | `translatePerturbedCall` restores name before dispatch (`perturbation.ts:200`) | source-verified |
| Runtime probe | not run | not re-probed |

## Trace

- Tool/schema: read tools.
- Registration/availability: canonical registry.
- Handler: canonical handlers.
- Engine mutation: canonical.
- Scheduler/Night caller: canonical.
- Persisted state/invariants: canonical.
- Observation/alert: prompt may show `_v2` names; state and read tools do not.
- Ledger/NAV: canonical.
- Source symbol: `src/farmbench/runner/perturbation.ts#translatePerturbedCall`.
- Evidence class: source-verified for name round trip; runtime absent.

## Result

Not verifiable at runtime here. Source evidence shows perturbed names cannot enter state, but there is no production probe proving baseline and renamed hash equality, and units arguments are not fully reversible.
