# Findings and fixes — validation boundary audit

Severity-ranked, proposals only. No repository file was changed.

## F1 — MEDIUM — generated tools without required-arg groups use an open validation schema

**Evidence (source-verified):** `src/farmbench/tools/registry.ts:234-253` `validationSchemaFor(domain, closed = false)` sets `additionalProperties: false` **only** when `closed` is true; `registry.ts:600-624` passes `true` only when `REQUIRED_TOOL_ARGS` or `CONDITIONAL_REQUIRED_TOOL_ARGS` has an entry for the tool (`registry.ts:272-290,393-422`). Tools without such an entry therefore accept unknown keys through Ajv. `lat.md/code-quality-improvements.md:31-35` explicitly records this as a deliberate partial gate and warns that a `NOT_FOUND` from a generated tool can be a schema gap rather than a missing capability.

**Exact fix:** build the complete per-tool key catalog from `VALIDATION_ARG_KEYS` + `fallbackArgKeysFor(name)` (`registry.ts:246,260-268`) and pass `closed: true` for every generated tool once the catalog is proven complete against `tests/unit/tools/tool-arg-keys.test.ts` and `tests/unit/tools/schema-handler-parity.test.ts`. Do **not** flip `closed` before that proof — it would reject currently valid legacy snake_case keys and change agent-visible behavior.

## F2 — LOW — provider payloads are shape-checked at parse, schema-checked only at dispatch

**Evidence (source-verified + runtime-probed):** `src/farmbench/providers/prompt.ts:684-731` validates JSON syntax, object shape, non-empty `name` and object `args` but applies no Ajv schema; `parseToolCallsFromText('not json')` returned `parseError: 'response is not valid JSON'` and a missing `name` returned `parseError: 'tool call entries need a name'` in the probe. Full schema validation occurs later at `dispatcher.ts:1203-1228`, still before any handler. `lat.md/error-model.md:35-39` describes provider payloads as a boundary validated against a closed schema, which is only accurate after dispatch.

**Exact fix:** either add a registry-schema lookup at `prompt.ts:722-729` (after `translatePerturbedCall` in `session.ts:828-830`, before `invokeBatch`) using `validateToolArgs`, or soften `lat.md/error-model.md:35-39` to say provider payloads are shape-checked at parse and schema-checked at dispatch. Prefer the documentation correction: duplicating schema validation would change retry/round-accounting semantics.

## F3 — LOW — persisted state uses a load-bearing shape check, not a closed schema

**Evidence (source-verified):** `src/farmbench/persistence/persisted-json.ts:82-138` checks clock/finance/ledger/arrays and ends with `return value as FarmState`; it does not enumerate every `FarmState` field. This is deliberate (`persistence-formats.md:35-37`), and tamper detection comes from the stored `state_hash` re-derived on read (`snapshot-storage.ts#parseSnapshotRow`). The probe `decodeJsonArtifact('{','state')` produced `PersistedDataError INVALID_PERSISTED_DATA` as designed.

**Exact fix:** none required. Do not replace the load-bearing check with a full engine schema copy — it would drift from `FarmState`. If stronger guarantees are desired, add invariants to `assertStateInvariants` (`state/invariants.ts#assertStateInvariants`), which already runs on snapshot reads, rather than duplicating shape logic here.

## F4 — LOW — rolled-back batch returns `ok: true` envelopes for calls whose state was reverted

**Evidence (source-verified):** `src/farmbench/runner/dispatcher.ts:1644-1654` accumulates results; on the first failure `restoreSessionMutable(session, snapshot)` reverts all state (`:1655`), but the earlier `ok: true` envelopes remain in `results` and are returned at `:1678-1696` with updated round metadata. No idempotency entries are cached for a failed batch (`:1692`), so the state is clean, but the caller sees a success record for a reverted operation. `session-snapshot.ts:102-160` confirms the rollback is complete.

**Exact fix:** in `dispatcher.ts`, after `restoreSessionMutable` at `:1655`, map already-collected successful results to a rejection envelope with a stable code (e.g. `BATCH_ROLLED_BACK`, which must be registered in `BOUNDARY_RESULT_CODES` and `ERROR_CODES` first) so the returned batch consistently reflects the rolled-back outcome. Do not change commit order, retry semantics or the 31 passing boundary tests' expectations without explicit operator sign-off.
