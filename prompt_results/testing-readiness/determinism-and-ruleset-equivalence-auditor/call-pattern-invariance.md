# Call-pattern invariance

Batching and `callId` choices are isolated through idempotency keys; terminal state is not expected to depend on call identity.

- **S** `src/farmbench/runner/dispatcher.ts#invokeTool` (`:832`) computes `idempotencyKey(session, name, args, callId)`, caches successful envelopes and closes a phase at the round limit (`:843–849`); `#invokeToolCore` validates raw args and normalizes aliases before handlers, while `ToolSession.roundsUsed`/`roundsByPhase` are the only call-pattern counters. `lat.md/tools.md#Dispatcher sessions` documents round budgets.
- **S** `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` and `src/farmbench/tools/tool-codes.ts#classifyToolError` are pure with respect to state; handler results are applied through `applyEffects`, which validates before committing.
- **R** a three-variant `callId`/batch comparison was **not** re-executed in this pass; earlier audit results (all variants converging to one final hash) are not reused as evidence here. The positive control for this audit is the exact reproduction of CLI and dispatcher no-op hashes (`26d5020f…`) under two call styles (direct `end_phase` loop in the CLI runner and `invokeTool` loop in the probe).
- **Low finding** batching charges one round per batch while individual calls charge one round each (`dispatcher.ts#invokeBatch` vs `#invokeTool`), so intermediate clock position can differ until a common `end_day`; document or charge per call.

Verdict: final-state invariance is supported by code and the two-style no-op control; intermediary phase-position equivalence is not guaranteed by the documented round policy.
