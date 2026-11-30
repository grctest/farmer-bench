# Gate 02 — Immediate and stateful

The first effect changes a persisted health, condition, quality, contamination, capacity, or liability field.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public action | Skipped care/milking/service reaches Night without a stamp | `src/farmbench/engine/care.ts#recordCareTask` |
| Schema | Caller args cannot inject grade/health truth | `src/farmbench/runner/tool-validation.ts#callerAttestationIgnoredArgs` |
| Registration | Attestation keys published for echo-and-discard | `src/farmbench/runner/tool-validation.ts#CALLER_ATTESTATION_ARG_KEYS` |
| Handler | Dispatcher is the single mutation entry point | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | Care status derives from persisted ages | `src/farmbench/engine/care.ts#careStatus` |
| Night caller | Neglect flag read by Night tick | `src/farmbench/engine/care.ts#herdIsNeglected` |
| Persisted state | Herd health and missed sessions persist | `src/farmbench/engine/state/herd-state.ts#HerdState` |
| Observation | Status change visible in observation build | `src/farmbench/engine/observe.ts#buildObservation` |
| Buyer gate | Same persisted severity read at sale | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` |
| Settlement | Mortality and loss settle as integer debt | `src/farmbench/engine/livestock-tick-helpers.ts#settleMortality` |

Verdict: Pass. Evidence class: source-verified.
