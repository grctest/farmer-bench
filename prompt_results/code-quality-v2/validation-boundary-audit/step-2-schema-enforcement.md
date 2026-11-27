# Step 2 — Check schema enforcement

Confirm each entry point validates against a closed schema and rejects unknown/out-of-range values with a typed error.

## Boundary-by-boundary acceptance/rejection matrix

| Boundary | Accepted | Rejected | Typed failure | Source |
|---|---|---|---|---|
| Catalog JSON | Valid JSON matching each bundled schema; known keywords only (`sharedAjv` is `Ajv({allErrors:true,strict:true})`) | Syntax error or schema failure; unknown schema keywords fail at compile time | `FarmBenchValidationError` (`VALIDATION_ERROR`) with joined `instancePath + message` details | `catalog/validate.ts:18,28-49,52-62` |
| Tool arg shape | `undefined`/`null` (no args), plain object | Array, string, number | `VALIDATION_ERROR` envelope with `issues: [{path:'/', message:'tool args must be a JSON object'}]` | `tool-validation.ts:74-77`; `dispatcher.ts:1205-1217` |
| Tool arg schema | Args matching declared or generated schema; `dry_run` only when `acceptsDryRun === true` | Schema violation → structured issues; `dry_run` on unsupported tool → issue at `/dry_run` | `VALIDATION_ERROR` envelope with `issues` (no throw, no handler invocation) | `tool-validation.ts:43-70`; `dispatcher.ts:1218-1228` |
| Generated-tool schema (no `REQUIRED_TOOL_ARGS` entry) | **Any additional properties** — `validationSchemaFor(domain)` omits `additionalProperties: false` unless `closed=true` | Wrong types for *known* arg keys; `closed=true` when required/conditional arg groups exist | `VALIDATION_ERROR` envelope | `registry.ts:234-253,600-624`; `lat.md/code-quality-improvements.md:31-35` |
| Provider payload (text) | Fenced JSON or raw JSON object; `calls` array or a single object; entries with string `name`, optional `callId`, object `args` | Invalid JSON; non-object entry; missing/empty `name`; non-object `args` | `{calls:[], parseError: '<reason>'}` → `NO_ACTION_RESPONSE`/malformed evidence, never a throw | `prompt.ts:684-731`; `session.ts:799-827` |
| Provider payload → tool call | Canonicalised call then full dispatcher arg validation | Any rejection above | `VALIDATION_ERROR` envelope; no handler reached | `session.ts:828-844`; `dispatcher.ts:1203-1228` |
| Persisted state read | Load-bearing shape: clock (finite ticks/yearIndex/day, valid phase), finance cash, ledger/postings, arrays and optional seams | Missing/wrong-type fields; bad phase | `PersistedDataError` code `INVALID_PERSISTED_DATA` | `persisted-json.ts:15-32,82-138` |
| Persisted hash read | Stored `state_hash` recomputed from canonical string and equal | Hash mismatch | `PersistedDataError` code `STATE_HASH_MISMATCH` | `persistence-formats.md:31-37`; `snapshot-storage.ts#parseSnapshotRow` |
| Persisted score/outcome | Safe-integer totals and `profitCents === terminal - opening`; outcome in published enum | Non-integer, non-reconciling, unknown outcome | `PersistedDataError` `INVALID_PERSISTED_DATA` | `persisted-json.ts:141-176,193-207` |
| Batch shape | ≤ `MAX_TOOL_CALLS_PER_ROUND` (12); `end_phase`/`end_day` only last | Oversized batch; misplaced phase advance | `BATCH_TOO_LARGE` / `PHASE_ADVANCEMENT_NOT_FINAL` envelopes, `chargeRound: false` | `dispatcher.ts:1610-1634`; `runner/limits.ts` |

## Source-verified gaps

- The "closed schema" promise is qualified for generated tools (row 4) and persisted state (row 7). Both qualifications are documented (`lat.md/error-model.md:39`, `lat.md/code-quality-improvements.md:31-35`, `lat.md/persistence-formats.md:35-37`) rather than accidental.
- Provider payload validation at parse time is **structural only**; full schema enforcement happens downstream at dispatch. Because dispatch precedes every handler (`dispatcher.ts:1203-1228`), malformed provider input still cannot reach engine state.

## Runtime-probed

`bun run catalog` EXIT=0; `bun test tests/unit/persistence/persisted-json-boundaries.test.ts tests/unit/runner/invoke-batch-rollback.test.ts tests/unit/tools/boundary.test.ts` → 31 pass / 0 fail (19.20s).

## Proposed fixes

F1–F3 in [findings-and-fixes.md](findings-and-fixes.md).
