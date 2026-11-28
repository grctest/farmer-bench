# Boundary acceptance/rejection matrix

Rows marked **runtime-probed** were observed during this re-audit; rows marked **source-verified** are inferred from current code paths. "Proposed" is a desired behavior, not current behavior.

| Boundary | Input | Current result | Expected / proposed | Evidence |
|---|---|---|---|---|
| Tool args (generated, closed schema) | known key with correct type (e.g. `sell_direct` with `channel`, `crop`, `quantity`, `lotId`) | ACCEPT — `validateToolArgs` returns `{ok:true}` | Accept | runtime-probed |
| Tool args (generated, closed schema) | `enforcePayback: true` on `buy_wildlife_control` | REJECT — key absent from `ALL_TOOL_ARG_KEYS` | ACCEPT (advertised in the tool description) | source-verified + runtime-probed (parity failure) |
| Tool args (generated, closed schema) | unknown key | REJECT — `additionalProperties: false` | Reject | source-verified |
| Tool args | `dry_run: true` on a tool not advertising `acceptsDryRun` | REJECT — structured `issues` | Reject | source-verified |
| Batch | `BATCH_TOO_LARGE` / misplaced `end_phase` | REJECT as retriable envelope, round not charged | Reject | source-verified |
| Batch rollback | first call fails after earlier successes | state restored; earlier envelopes flipped to `ok:false`, `code:'VALIDATION_ERROR'`, `reason:'ROLLED_BACK'`; no idempotency cached | Same (proposed: dedicated `BATCH_ROLLED_BACK` code) | source-verified |
| Provider payload | malformed JSON text | REJECT `parseError: 'response is not valid JSON'` | Reject | source-verified (previous audit probe retained) |
| Provider payload | tool-call entry without `name` | REJECT `parseError: 'tool call entries need a name'` | Reject | source-verified |
| Provider payload | well-formed entry with object `args` | ACCEPT at parse; schema-checked later at dispatch | Document this two-stage boundary | source-verified |
| Persisted read | corrupt JSON (`'{'`) | REJECT `PersistedDataError INVALID_PERSISTED_DATA` | Reject | source-verified (previous audit probe retained) |
| Persisted read | valid load-bearing shape, unknown extra field | ACCEPT — `return value as FarmState` | Accept by design; tamper caught by `state_hash` re-derivation | source-verified |
| Catalog load | schema-invalid catalog entry | REJECT `FarmBenchValidationError` via strict Ajv | Reject | source-verified |

## Note

`lat.md/error-model.md:35-39` describes provider payloads as validated against a closed schema at the boundary; in current code they are shape-checked at parse and schema-checked at dispatch. `lat.md/code-quality-improvements.md:32-35` accurately describes the partial generated-tool rollout in prose but now conflicts with the code (all generated tools are closed). Both documentation statements are proposals for correction; no doc was edited.
