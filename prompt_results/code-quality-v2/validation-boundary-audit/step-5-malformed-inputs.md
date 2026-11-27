# Step 5 — Exercise malformed inputs

Fixed-seed probes for missing fields, wrong types, aliases, oversized batches and corrupt persisted JSON. All probes below were **actually run** (runtime-probed) in one read-only `bun -e` process; raw output saved to `/tmp/opencode/ev-validation-probes.txt`. No repo files were written.

## Captured output

```
shape undefined true
shape array false
shape string false
schema missing {"ok":false,"issues":[{"path":"","message":"must have required property 'fieldId'"}]}
schema valid {"ok":true}
bad json {"calls":[],"parseError":"response is not valid JSON"}
missing name {"calls":[],"parseError":"tool call entries need a name"}
decode PersistedDataError INVALID_PERSISTED_DATA state contains invalid JSON
outcome PersistedDataError INVALID_PERSISTED_DATA unknown run outcome: wat
```

## Interpretation

| Probe | Boundary symbol | Observed behavior |
|---|---|---|
| `hasValidArgShape(undefined)` | `tool-validation.ts:74-77` | `true` — no args is legal; dispatcher passes `{}` at `dispatcher.ts:1218` |
| `hasValidArgShape([])` / `("x")` | same | `false` → `VALIDATION_ERROR` envelope with `path: '/'` |
| `validateToolArgs` with declared schema, missing `fieldId` | `tool-validation.ts:54-70` | `ok:false`, Ajv issue `path: ''` (Ajv's `instancePath` is empty for the root, mapped at `:67`) |
| `validateToolArgs` with `fieldId: 'F-1'` | same | `ok:true` |
| `parseToolCallsFromText('not json')` | `prompt.ts:693-696` | structured `parseError`, no throw |
| `parseToolCallsFromText` entry without `name` | `prompt.ts:710-712` | structured `parseError`, no throw |
| `decodeJsonArtifact('{', 'state')` | `persisted-json.ts:69-78` | `PersistedDataError` / `INVALID_PERSISTED_DATA` with artifact label |
| `parsePersistedOutcome('wat')` | `persisted-json.ts:193-207` | fails closed with the same code |

## Not probed here

- Oversized batch and misplaced phase advance: covered by `tests/unit/runner/invoke-batch-rollback.test.ts`, which passed in the 31-test boundary batch (runtime-probed).
- Legacy snake_case alias normalization: source-verified at `dispatcher.ts:1436` (`normalizeToolArgKeys(args)`); no live alias probe was run.
- A full fixed-seed CLI run submitting a malformed batch through the provider loop was not executed; no end-to-end transcript claim is made.

No probe produced a partial state mutation (all failures were pre-handler or pre-read).

## Proposed fixes

F1 (generated-tool closed schemas) and F4 (rolled-back batch envelope status) in [findings-and-fixes.md](findings-and-fixes.md). Do not loosen any schema or accept a previously rejected value.
