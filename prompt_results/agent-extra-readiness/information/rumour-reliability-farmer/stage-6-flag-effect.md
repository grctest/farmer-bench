# Stage 6 — Flag effect

Does `knowledgeFlagReduction` change a real risk rate or decision, or is it export-only?

## Evidence matrix

| Check | Result | Evidence |
| --- | --- | --- |
| Reduction table published | Yes | `KNOWLEDGE_FLAG_REDUCTION` `src/farmbench/engine/info-network.ts:629-635` |
| `knowledgeFlagReduction` exported | Yes | `info-network.ts:638-644` |
| Live caller | Yes | `adjustedRiskRate` `info-network.ts:647-658` called at `info-advice.ts:565` |
| Changes a risk rate | **No** | the call is `adjustedRiskRate(1, flags)`, used as a fidelity factor on advice noise |
| Changes a work order | **No** | no work-order/scheduler caller |
| `attend_event` description claims risk reduction | Yes | `info-events.ts:32` "reduces the relevant risk rate" |

## Trace

- Tool/schema: `adjustedRiskRate(baseRate, heldFlags)`.
- Handler: `info-advice.ts:558-567` multiplies fidelity.
- Engine mutation: none from flags; only the observation band/noise tightens.
- Scheduler/Night caller: none.
- Observation/alert: `observationFidelity` echoed (`info-advice.ts:771`).
- Source symbol: `src/farmbench/engine/info-network.ts#knowledgeFlagReduction`.
- Evidence class: source-verified.

Verdict: Partially functional. Not export-only, but the effect is advice noise, not risk.
