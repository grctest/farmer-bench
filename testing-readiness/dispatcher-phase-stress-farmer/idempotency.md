# Idempotency

**Verdict: GUARDED.** Reusing a `callId` with different arguments cannot replay a stale envelope, duplicates do not double-post, and `undefined` arguments are rejected rather than throwing.

### Intent (docs)

`lat.md/tools.md#Dispatcher sessions`: "the idempotency key combines an optional `callId` with a content hash of tool name, arguments, phase and round so a reused id with different arguments cannot replay a stale result." `lat.md/tool-domains.md#Argument normalization` — alias mirroring at the invoke boundary. `lat.md/runner-internals.md#Guards, limits, and validation` — `MAX_CALL_ID_CHARS`.

### Reality (source)

- `src/farmbench/runner/dispatcher.ts:695-713` — `idempotencyKey` = `canonicalHash({name, args: stripUndefinedValues(args ?? null), phase, day, yearIndex})`; with no `callId` it is `native:${roundsUsed}:${digest}` (round-scoped), otherwise `${callId}:${digest}`.
- `src/farmbench/runner/dispatcher.ts:660-675` `stripUndefinedValues`, `:677-688` `hasUndefinedArg`; `:897-911` rejects any `undefined` value with `VALIDATION_ERROR` **before** hashing/handler.
- `src/farmbench/runner/dispatcher.ts:750-783` — overlong `callId` → `VALIDATION_ERROR`; cache hit returns the stored envelope; transcript entry recorded on first invocation only.
- `src/farmbench/tools/registry-types.ts:199-246` — `TOOL_ARG_ALIASES` / `normalizeToolArgKeys` mirror snake_case ids before handlers.
- `src/farmbench/runner/dispatcher.ts:1164-1177` — unregistered handler code → `HARNESS_ERROR` recorded via `pushHarnessError` (`:786-793`); `:462-467` `requireToolResultCode` throws only for codes that pass `isKnownToolCode`.

### Observed (seed 1, probe2)

Sequence of `update_memory` calls:

| Step | callId | args value | code | state hash (prefix) | roundsUsed |
|---|---|---|---|---|---|
| r1 | `C1` | `alpha` | OK | `985d4c2a…` | 1 |
| r2 | `C1` | `alpha` (repeat) | OK | `985d4c2a…` (cached) | 1 |
| r3 | `C1` | `beta` (changed) | OK | `710f1de3…` | 2 |
| r4 | `C2` | `beta` (new id) | OK | `710f1de3…` | 3 |

`replayBlocked: true` — r3 did not return r1's hash. Memory seam contained both values; no stale replay.

Double-post probe (`post_custom_offer {offerId:'o1',rateCents:1000,units:2}` mutates `programsState.applications`): count `0 → 1 → 1 → 1` for callIds `OFFER-1`, `OFFER-1`, `OFFER-2`; codes `OK, OK (cached), ALREADY_SETTLED` (handler-level key dedupe). All three hashes identical (`9f93c906…`). No double-post.

`undefined` probe: `invokeTool(session,'get_observation',{bogus:undefined})` → no throw, `code:'VALIDATION_ERROR'`, `status:'rejected'`, issue `{path:'/', message:'tool args must not contain undefined values'}`.

### Cross-relevance

- `agent-readiness-v2/large-crew-multi-foreman-farmer/findings-and-fixes.md` **CF-10(b)** and `stage-1-hiring.md:25`: `idempotencyKey` threw `Canonical JSON does not allow values of type undefined` for `{workerId:undefined}`. **Fixed in current tree** (`stripUndefinedValues` + `hasUndefinedArg`).
- `agent-readiness-v2/forage-hay-enterprise-farmer/findings-and-fixes.md:87` N3 and `stage-1-orientation.md:21,26`: same crash for `manage_forage {targetHeadDays:undefined}`; proposed fix "sanitize args before canonicalHash" — now implemented at `dispatcher.ts:660-675`.
- `agent-readiness-v2/certified-organic-ecosystem-farmer/findings-and-fixes.md` CE-7 and `land-expansion-leasing-farmer` LE-17 concern result-code classification of recoverable errors, covered in `result-codes.md`.

### Assessment

**Guarded.** The composite key, per-round native keys, `undefined` sanitization, overlong-id rejection, and handler-level dedupe all held under reuse stress. `lat.md`'s stated invariant is true in current code.
