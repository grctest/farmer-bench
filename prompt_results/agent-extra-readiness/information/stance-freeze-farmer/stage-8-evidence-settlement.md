# Stage 8 — Evidence and settlement

Does the named probe show the stance changing fairness evidence only, never tool payloads or settlement?

## Evidence matrix

| Check | Evidence | Class |
| --- | --- | --- |
| Stance can enter prompt in provider loop | `src/farmbench/providers/session.ts:574`; `src/farmbench/providers/prompt.ts:557` | source-verified |
| Stance cannot enter dispatcher settlement | no stance reference in `src/farmbench/runner/dispatcher.ts` invoke path | source-verified |
| Persona harness does not apply stance | `src/farmbench/runner/personas.ts:767-770`, `:798` | source-verified |
| Separability verdict not supplied to V1 | `src/farmbench/validity/evidence.ts:95` (optional, unsupplied) | source-verified |
| Fixed-seed 365-day probe | not run in this environment | not re-probed |

## Trace

- Tool/schema: full-season/provider day + persona harness.
- Registration/availability: `runPersona`, `runProviderDay`.
- Handler: harness loops.
- Engine mutation: never stance-dependent.
- Scheduler/Night caller: canonical state.
- Persisted state/invariants: provenance records stance.
- Observation/alert: only prompt text.
- Ledger/NAV: canonical.
- Source symbol: `src/farmbench/runner/personas.ts#runPersona`, `src/farmbench/providers/prompt.ts#buildDayPrompt`.
- Evidence class: source-verified for wiring; runtime not collected.

## Result

Not verifiable at runtime here. Source evidence supports "fairness label only, settlement frozen", but the fairness *evidence* half is not live: the harness labels without applying stance and the separability report is never supplied to the gate.
