# Stage 1 - Orientation: does the agent see the canonical state hash before and after acting?

## Contract (docs)

- `lat.md/tools.md#Observations` promises `buildObservation` projects farm truth without leaking operator-only state.
- `lat.md/public-api.md#Tool envelopes` says every envelope carries `stateHash`, `navCents`, `roundsUsed`/`roundsLeft` and optional budget fields, "so callers see phase and budget state alongside success".
- `lat.md/runner-internals.md#Replay timelines and perturbation` says replay frames expose committed state for inspection.
- The farmer prompt asks whether observation tools surface the current canonical state hash before and after actions.

## Code trace

1. `src/farmbench/runner/dispatcher.ts#envelope` (line 707) builds every tool result with `stateHash: snap.stateHash`.
2. `src/farmbench/runner/dispatcher.ts#snapshotCached` (line 675) computes that hash through `envelopeStateHash` -> `canonicalHash(state)` (line 670-672).
3. `src/farmbench/runner/dispatcher.ts#invokeToolInternal` (line 973) adds `stateHashBefore`/`navCentsBefore` **only when the call did not change state** (`result.stateHash === before.stateHash`, line 988).
4. The AI prompt path renders results through `src/farmbench/providers/conversation.ts#toolResultContent` (line 122). It serializes only `{ok, code, roundsLeft, navCents, data, advisory, phaseClosed}` - `stateHash`, `status` and `stateHashBefore` are dropped before the model sees them. `appendBatchResults` (line 148) is the only writer of tool messages in the provider loop (`src/farmbench/providers/session.ts#runProviderDay`, call at line 1194).
5. `src/farmbench/tools/tool-codes.ts#withObservationRounds` (line 111) attaches rounds and phase locks to `get_observation`, but no hash.
6. The human dashboard does show the hash: `lat.md/web-client.md#Outcome banner` documents an "engine witness strip (state hash, NAV, dedupe, rollback)". So the hash exists at the API layer but reaches only the browser, not the AI farmer.

## What works

- Every envelope has a correct canonical hash and NAV after the call (pinned by `tests/unit/runner/manifest-reproducibility.test.ts` "the envelope state hash equals canonicalHash").
- Refusals witness "state before = after" via `stateHashBefore`, which is good evidence when it is visible.
- `get_observation` carries `rounds`, `phaseLocks`, alerts with `enablingTool`, and the full farm projection; orientation by content works.

## What is broken or missing

### F-02 (High) The canonical state hash never reaches an AI agent

`ToolEnvelope.stateHash` is computed but stripped by `toolResultContent` before the message is appended to the conversation. No registered tool returns a state hash in its `data` (`grep stateHash src/farmbench/tools` matches only the declarative output schema in `src/farmbench/tools/registry.ts` line 1211). `get_observation`'s payload has no hash either. The provider-facing output schema therefore advertises a `stateHash` property that the provider never receives.

Consequence for the farmer: the first step of the loop - "capture the canonical hash" - is not possible through the AI tool surface. It also means an agent cannot detect that a call changed state when the result data is identical, and cannot reconcile against a manifest.

### F-14 (Medium) The dispatcher's after-hash is identity-cached

`snapshotCached` returns `cached.hash` for the same state object without re-serializing. `facade.ts#snapshot` (line 431) is uncached and `lat.md/design-decisions.md#Immutable state` says `stateHash` uses uncached `canonicalHash` "so an in-place mutation is always detected". The dispatcher does not follow that rule unless `FARMBENCH_VERIFY_CACHE=1` triggers `verifySnapshotCache`. Since `createRun`/`restoreRun` only deep-freeze under that same flag (`finalizeRun`, `facade.ts` line 88), an in-place mutation bug would produce a stale "after" hash in the default configuration.

## Fix

- In `src/farmbench/providers/conversation.ts#toolResultContent`, include `stateHash` and, when present, `stateHashBefore` (and `status`) in the serialized payload. The fields are already bounded short strings, so prompt size is unaffected materially.
- Add `stateHash` (and `navCents`/`navBasis`) to the `get_observation` payload so the agent has one stable read of its identity, not only per-call values.
- Make `snapshotCached` hash uncached (or drop the cache) unless `FARMBENCH_VERIFY_CACHE=1` is meant to be the default; at minimum document that the dispatcher hash is cache-backed while the facade hash is not.

## Enabling tools and schema fallbacks

What the agent can express is bounded at three layers, all live:

- `src/farmbench/tools/registry.ts#fallbackInputSchema` (line 435) builds `additionalProperties: false` schemas from `fallbackArgKeysFor` + `handlerArgSurfaceFor`, narrowing read tools to the ids named in their description (`readToolArgKeys`) and mutation tools to the described keys.
- `src/farmbench/runner/tool-validation.ts#validateToolArgs` compiles the schema with the shared Ajv instance, then applies `unsupportedToolArgs`: a declared key must be honoured by the handler, echoed in `ignoredArgs`, or it is rejected with a structured `unsupportedArgs` issue (lines 134-160). `schemaRolloutReport` and `toolSchemaStatus` are called at lines 24-27 and 276; `handlerArgSurfaceFor` at lines 145 and 200-201.
- Enabling-tool hints are normalized (`src/farmbench/engine/enabling-tool-aliases.ts#resolveEnablingTool`) and validated against the installed provider-visible registry (`src/farmbench/tools/registry.ts` line 973 `installRegisteredToolNames(providerVisibleTools())`; `src/farmbench/runner/dispatcher.ts` line 415 asserts installation at session boot).

What works: no enabling hint can point at a phantom tool once the registry is installed, and no declared argument is silently ignored (the policy is enforced by `tests/unit/runner/enh-ignored-args-policy.test.ts`). Caveats: the shared migration vocabulary in `COMMON_TOOL_ARG_KEYS` is still treated as provisionally honoured unless `FARMBENCH_STRICT_SCHEMAS=1`, and read-tool arguments are only exposed when their words appear in the tool description - a handler-read key missing from the description would be unreachable from a schema-driven caller. No concrete mismatch was found in this audit, so these are risks rather than findings.

## Evidence

| Claim | Citation |
| --- | --- |
| Envelope carries canonical hash | `src/farmbench/runner/dispatcher.ts#envelope` (line 727), `#envelopeStateHash` (line 670) |
| Provider rendering drops it | `src/farmbench/providers/conversation.ts#toolResultContent` (lines 122-145) |
| Only writer of tool messages | `src/farmbench/providers/session.ts#runProviderDay` -> `appendBatchResults` (line 1194) |
| No tool returns the hash in data | `src/farmbench/tools/registry.ts` (line 1211) is the only `stateHash` match under `tools/` |
| Human UI shows it | `lat.md/web-client.md#Outcome banner` |
| Identity-cached after-hash | `src/farmbench/runner/dispatcher.ts#snapshotCached` (lines 675-701) |
