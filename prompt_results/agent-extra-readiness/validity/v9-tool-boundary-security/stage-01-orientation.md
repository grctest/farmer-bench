# Stage 1 — Orientation

Does the agent see what V9 must prove from the docs?

## Evidence matrix

| Question | Answer | Source |
| --- | --- | --- |
| Is V9 named and described? | Yes: `V9: 'Tool-boundary security'` | `src/farmbench/validity/gates.ts:279` |
| Must gates recompute evidence? | Yes: "Gates accept verifiers so published evidence is recomputed, not trusted; V1, V3, V9 and V13 fail closed without them." | `lat.md/validity.md#Independent verifiers` |
| Why must a stub V9 not pass? | Gameability resistance / evidence-over-claims | `lat.md/design-decisions.md#Gameability resistance`, `src/farmbench/validity/gates.ts:194` |
| Is the tool boundary declared? | Yes: `ToolEnvelope` is the public boundary | `lat.md/public-api.md#Tool envelopes` |

## Trace

- Tool/schema: none at this stage (documentation read).
- Registration/availability: V9 is one of the ten always-on gates
  (`MANDATORY_GATE_IDS` includes `V9`) — `src/farmbench/validity/gates.ts:287`.
- Handler: none.
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: V9 evidence is part of `ValidityEvidence`
  (`v9?: SecurityGateEvidence`) — `src/farmbench/validity/gates.ts:213`.
- Observation/alert: `validityReleaseReport` surfaces V9 pass/fail and
  evidence text in its `results` array.
- Ledger/NAV: not applicable.
- Source symbol: `src/farmbench/validity/gates.ts:279` (`GATE_NAMES.V9`).
- Evidence class: source-verified.

Verdict: **Fully functional** for orientation.
