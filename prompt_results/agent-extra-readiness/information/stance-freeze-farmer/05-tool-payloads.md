# Stage 5 — Tool payloads

Are tool results byte-identical across stances for the same seed and actions?

**Yes, by construction.**

- `ToolSession` has no stance field: `SessionOptions` carries observability and dry-run
  style knobs (`runner/dispatcher.ts:240-250`), and the session object sets observability
  at `dispatcher.ts:480-483` but never a stance.
- `ToolInvocationContext` exposes catalog, capacity, seed, `includeYesterday` and grid
  caches only (`tools/registry-types.ts:45-54`), so no handler can read a stance.
- Stance enters only `ProviderDayOptions` → `buildDayPrompt` (`providers/session.ts:620`).
- The only stance-carrying outputs are run metadata: `ResultProvenance.stance`
  (`runner/results.ts:203-205`), the season attempt record (`season/attempt.ts:586`) and
  `DriverResult.stancePromptLine` (`runner/lifecycle-drivers.ts:1281`). None is a tool
  payload.

This is the strongest part of the lens: even a malicious or buggy stance directive cannot
change what a tool returns for a given call.

## Caveat

The equality is between *identical calls*. Because no harness produces identical call
sequences under different stances (03-persona-runs.md), the property is proven at the
boundary but not exercised end-to-end.

**Runtime not re-probed.**
