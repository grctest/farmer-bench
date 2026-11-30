# Gate 02 — Immediate and stateful

The skip changes a persisted age, counter, severity, reserve, grade, or liability field.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public action | Omitted chore leaves last-done stamp stale | `src/farmbench/engine/care.ts#recordCareTask` |
| Schema | Caller attestation echoed and discarded | `src/farmbench/runner/tool-validation.ts#callerAttestationIgnoredArgs` |
| Registration | Attestation keys published | `src/farmbench/runner/tool-validation.ts#CALLER_ATTESTATION_ARG_KEYS` |
| Handler | Single dispatcher entry for mutations | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | Care status derives from persisted ages | `src/farmbench/engine/care.ts#careStatus` |
| Night caller | Neglect flag read every Night | `src/farmbench/engine/care.ts#herdIsNeglected` |
| Persisted state | Missed milkings counter persists | `src/farmbench/engine/state/herd-state.ts#HerdState` |
| Observation | Reserve alerts read persisted cover | `src/farmbench/engine/livestock-reserves.ts#reserveCoverageDays` |
| Buyer gate | Hunger/thirst tiers derive from shares | `src/farmbench/engine/livestock-reserves.ts#hungerTierForShare` |
| Settlement | Condition trend falls on persisted data | `src/farmbench/engine/livestock-reserves.ts#conditionTrendIsFalling` |

Verdict: Pass. Evidence class: source-verified.
