# Stage 2 — Assemble

Calling `buildValidityEvidence` with a partial input: are absent sections left
absent rather than defaulted?

## Evidence matrix

| Question | Answer | Source |
| --- | --- | --- |
| Absent sections omitted? | Yes: each section guarded by `input.X === undefined ? {} : {...}` | `src/farmbench/validity/evidence.ts:109-178` |
| Defaults injected? | No default evidence is fabricated | `src/farmbench/validity/evidence.ts:109-178` |
| Normalizer handles nested or flat? | Yes | `src/farmbench/validity/evidence.ts:253-351` |
| Non-object `vN` section | Throws `TypeError` | `src/farmbench/validity/evidence.ts:256-260` |

## Trace

- Tool/schema: `ValidityEvidenceInput` → `ValidityEvidence`.
- Registration/availability: exported; used by the collector and publish gate.
- Handler: `buildValidityEvidence` (`evidence.ts:109`).
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: output has only supplied keys.
- Observation/alert: downstream gates render absent sections as `missing()`.
- Ledger/NAV: not applicable.
- Source symbol: `src/farmbench/validity/evidence.ts#buildValidityEvidence`.
- Evidence class: source-verified.

Verdict: **Fully functional**.
