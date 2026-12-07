# Stage 5 — Round trip

At `--seed 1`, do baseline and `renamed` produce identical state transitions?

## Evidence matrix

| Check | Evidence | Class |
| --- | --- | --- |
| Suffix append/strip is inverse | `src/farmbench/runner/perturbation.ts:111-135` | source-verified |
| Same canonical call reaches dispatcher | `src/farmbench/providers/session.ts:911-913` | source-verified |
| Dispatcher ignores the perturbation label | no perturbation reference in `src/farmbench/runner/dispatcher.ts` invoke path | source-verified |
| Area units asymmetry can change args | `src/farmbench/runner/perturbation.ts:153-177`, `288-305` | source-verified |
| Same-seed diff | not executed in this environment | not re-probed |

## Trace

- Tool/schema: full tool surface.
- Registration/availability: canonical registry.
- Handler: canonical handlers.
- Engine mutation: determined by translated args.
- Scheduler/Night caller: canonical.
- Persisted state/invariants: canonical.
- Observation/alert: prompt only.
- Ledger/NAV: follows state.
- Source symbol: `src/farmbench/providers/session.ts#runProviderDay`.
- Evidence class: source-verified for names; units not proven.

## Result

Partially verifiable. For the `renamed` profile the round trip is name-only and should be exact. For `units`, a model echoing displayed hectares under an acre-named key can mutate different state. Runtime baseline-vs-renamed hashes were not collected.
