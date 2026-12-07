# Stage 4 — Observation shape

Trace `adviceObservation`; exactly which fields are published and which are concealed?

## Evidence matrix

| Field | Published | Concealed |
| --- | --- | --- |
| `sourceId`, `kind` | yes | — |
| `value` (noisy, 2 dp) | yes | — |
| `errorBand` (coarse, 0.25 buckets) | yes | — |
| `accuracy`, `bias` | yes | — |
| `conflictOfInterest` | yes | — |
| engine `truth` | — | yes, never in the output |
| realized noise draw / exact error | — | yes |

## Trace

- Tool/schema: `AdviceObservation` interface `src/farmbench/engine/info-network.ts:405-418`.
- Handler: `adviceObservation` `info-network.ts:431-470`.
  - `value = truth * (1 + bias) + noise * (1 - accuracy) * |truth|` (`:445-448`).
  - `errorBand = ceil(((|bias| + spread) * max(1, |value|) * 1.5 * fidelity) * 4) / 4` (`:451-460`).
- Engine mutation: none; it is a pure observation builder.
- Persisted state: the read persists only `value` and `errorBand` (`info-advice.ts:613-625`).
- Observation/alert: returned as `observation` in the tool result (`info-advice.ts:798`).
- Evidence class: source-verified.

Verdict: Stage functional. The published shape omits truth and the exact realized error.
