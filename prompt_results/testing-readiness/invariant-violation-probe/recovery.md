# Recovery after rejection

Dispatcher failures are bounded envelopes; batch state rolls back on a failed result and the session remains usable.

- **S** `src/farmbench/runner/dispatcher.ts#invokeToolCore` validates args before handler invocation, classifies handler throws through `src/farmbench/tools/tool-codes.ts#classifyToolError`, and records harness faults without crashing (`ToolSession.harnessErrors`). `#invokeBatch` rolls back to a saved state snapshot when any call returns `ok:false`. Phase locks use 3-strike `failureCounts` with `lockedUntilPhase`.
- **S** `src/farmbench/core/errors.ts` defines the typed validation/harness boundary; `lat.md/error-model.md#Validation boundaries` documents it.
- **R** several malformed/failed calls were exercised in the companion schema-fuzz audit on the same source copy (wrong types, unknown tool, unknown ids): all returned structured `rejected` envelopes and the session accepted subsequent calls. No half-applied mutation was observed. These are reused as cross-audit evidence only where explicitly labelled; no new recovery probe was run here.
- **S** because hub validation is Night-only by default (`facade.ts:305`), a state rejected by a tool is rolled back at the dispatcher layer; there is no evidence of an invalid state surviving a normal tool call in the audited paths.

Verdict: transactional recovery holds; the residual risk is direct-state injection bypassing the hub (IP-1) rather than tool-level recovery.
