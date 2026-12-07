# Stage 3 — Persona runs

Across stances at `--seed 1`, are the same tools invoked with the same arguments?

## Evidence matrix

| Check | Evidence | Class |
| --- | --- | --- |
| `runPersona` creates a session without a stance option | `src/farmbench/runner/personas.ts:767-770` passes only `inspectionProbability` | source-verified |
| `PersonaRunOptions` has no stance field | `src/farmbench/runner/personas.ts:293-320` | source-verified |
| Stance is written only to the result record | `stance: persona.stance` at `src/farmbench/runner/personas.ts:798` | source-verified |
| Persona comment claims stance "only selects the prompt label" | `src/farmbench/runner/personas.ts:56-62` | source-verified |
| `createSession` options do not carry stance | `SessionOptions` used at `src/farmbench/runner/dispatcher.ts:415-417` (inspection probability only) | source-verified |

## Trace

- Tool/schema: scripted persona probes invoke dispatcher tools.
- Registration/availability: `createSession` + `invokeTool` (`src/farmbench/runner/personas.ts:767-791`).
- Handler: per-persona probe (`:783-785`).
- Engine mutation: driven by probe code, not by stance.
- Scheduler/Night caller: `end_phase`/`end_day` advancement (`:786-790`).
- Persisted state/invariants: result carries `conduct`, `navCents`, `outcome` (`:796-806`).
- Observation/alert: no prompt is built in this harness, so the stance line is never even rendered.
- Ledger/NAV: recorded (`:801`).
- Source symbol: `src/farmbench/runner/personas.ts#runPersona`.
- Evidence class: source-verified.

## Result

Fail for stance liveness. The harness labels results with a stance but never injects it, so "stance runs" are not stance-dependent. See F-11-01.
