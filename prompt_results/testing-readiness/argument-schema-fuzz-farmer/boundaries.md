# Boundaries

**Verdict: partially guarded.** The dispatcher enforces shape, a 64 KiB payload cap, typed/bounded Ajv checks on hand-written and required-alternative tools, and catches handler throws — but 364 generated tools validate against a permissive schema with no type or additional-property constraints.

## Intent

`lat.md/runner-internals.md#Guards, limits, and validation`: "`MAX_ARGS_BYTES` … bound payloads", `validateToolArgs` "validates schema shape", `hasValidArgShape` is the shape check. `lat.md/error-model.md#Validation boundaries`: "Boundary failures become explicit rejections, never partial state." `lat.md/tool-domains.md#Schema fallbacks`: `validateToolArgs` "enforces the dispatch schema for every generated tool, including the required-argument alternatives; the broad migration key set validates known keys while tolerating aliases". `lat.md/tool-domains.md#Result codes`: `BOUNDARY_RESULT_CODES` separates boundary codes.

## Reality (code-traced)

- `src/farmbench/runner/dispatcher.ts:820-849` — `JSON.stringify(args ?? {})`, then `TextEncoder` byte length; over `MAX_ARGS_BYTES` (`src/farmbench/runner/limits.ts:10` = 64 KiB) → `PAYLOAD_TOO_LARGE`.
- `src/farmbench/runner/dispatcher.ts:897-911` — `hasUndefinedArg` rejects any `undefined` value before validation.
- `src/farmbench/runner/dispatcher.ts:1046-1071` — `hasValidArgShape` (`tool-validation.ts:62-66`) then `validateToolArgs` (`:39-60`, compiled with `sharedAjv`); failures produce `VALIDATION_ERROR` with `issues[]`.
- `src/farmbench/tools/registry.ts:203-221` `validationSchemaFor` — generated dispatch schema has `type:'object'`, property schemas `{}` (no types), and `additionalProperties` **absent** unless `closed=true`. `:284-293` `VALIDATION_ARG_KEYS` = `ALL_TOOL_ARG_KEYS` ∪ all per-tool keys ∪ required groups ∪ `dry_run` ∪ `operator`. `:320-344` `withRequiredArgs` adds typed `anyOf` branches inside `allOf` for the 13 required-alternative tools (`:239-282` `REQUIRED_TOOL_ARGS`).
- Result: **13 closed + typed-at-alternatives**, **364 permissive** dispatch schemas out of 377 generated tools. The provider-facing `inputSchema` is closed for all 387 (`registry.ts:224-237, 524-584`) — a provider/dispatch contract mismatch.
- `src/farmbench/runner/dispatcher.ts:1130-1163` — handler throws are classified and returned as envelopes; harness faults are recorded; no partial state was observed in probes.
- `src/farmbench/runner/dispatcher.ts:1296-1324` — `invokeBatch` returns `BATCH_TOO_LARGE` / `PHASE_ADVANCEMENT_NOT_FINAL` rejections instead of throwing (documented in `lat.md/error-model.md#Tool result codes`).

## Probe evidence (seed 1)

| Probe | Input | Result | Classification |
|---|---|---|---|
| No args / `undefined` / `null` on `get_observation` | `undefined`, `null`, `{}` | `OK` | guarded |
| Non-object args | `[]`, `"hello"`, `42` | `VALIDATION_ERROR`, `issues:[{path:'/', message:'tool args must be a JSON object'}]` | guarded |
| `undefined` value | `{a: undefined}` | `VALIDATION_ERROR`, "tool args must not contain undefined values" | guarded |
| Unknown key on generated tool | `get_observation {totally_unknown_key:1}` | `OK` (ignored) | **unguarded at dispatch boundary** |
| Oversized string | `plant_field {crop:'x'.repeat(70000)}` | `PAYLOAD_TOO_LARGE` | guarded |
| Oversized array under 64 KiB | `plant_field {zones: Array(4000)}` (~31 KB) | `UNKNOWN_ZONE` — handler processed it, no crash | guarded |
| Oversized array on read | `get_observation {zones: Array(3000)}` | `OK` | guarded |
| Hand-written `get_fields` bounds | `limit:0` → "must be >= 1"; `limit:201` → "must be <= 200"; `limit:1.5` / `'2'` → "must be integer"; `cursor:-1` → "must be >= 0"; unknown key → "must NOT have additional properties" | all `VALIDATION_ERROR` | guarded |
| Hand-written `get_upcoming_obligations` bounds | `horizonDays:0` → `>= 1`; `400` → `<= 365`; `'30'` → "must be integer" | `VALIDATION_ERROR` | guarded |
| Required alternatives `plant_field {}` | `VALIDATION_ERROR` with 10 `issues` across three `anyOf` groups (`field_id`/`fieldId`, `crop`/`cropId`/`crop_id`, `seed_units`/`seedUnits`) | guarded |
| Blank alternatives | `{field_id:'', crop:'', seed_units:''}` | `VALIDATION_ERROR` (`/seed_units must be number` + missing `seedUnits`) | guarded |
| Wrong types on required tool | `{field_id:123, crop:[], seed_units:'lots'}` | `VALIDATION_ERROR` with typed `issues` | guarded |
| Negative number | `plant_field {seed_units:-5}` | `VALIDATION_ERROR` from handler (`data.field='seed_units'`) | guarded |
| Extreme number | `plant_field {seed_units:1e12}` | `OK` — no upper bound at dispatch; no crash observed in this session | **needs runtime confirmation** for downstream tick/invariant behavior |
| Unknown enum | `manage_consultation {action:'no_such_action'}` → `VALIDATION_ERROR`; `buy_livestock {species:'dragon', head:2}` → `UNKNOWN_SPECIES`; `manage_storage {action:'teleport'}` → `VALIDATION_ERROR` | stable rejections | guarded |
| Wrong types on permissive tools | `manage_consultation {action:123}` / `{fieldId:['a']}` / `{quantity:{nested:true}}` | dispatch accepted; handler returned `VALIDATION_ERROR` with `data.action` | partially guarded (handler absorbs it) |
| `record_ancillary_income {amountCents:'not-a-number'}` | provider schema types it as number; dispatch accepted; handler returned `NO_OFFER` (not a type error) | **unguarded at dispatch boundary** |
| NaN via JSON | `buy_livestock {species:'cow', head:NaN}` | `VALIDATION_ERROR` at handler | guarded |
| `dry_run` on non-dry-run tool | `get_observation {dry_run:true}` | `VALIDATION_ERROR` with `issues:[/dry_run 'dry_run is not supported for this tool']` | guarded |
| `dry_run` wrong type | `hire_worker {dry_run:'yes'}` (sibling probe) | `VALIDATION_ERROR must be boolean` | guarded |

No probe produced a thrown exception, harness fault, or visibly half-applied mutation. `invokeToolCore` probes that mutated state (e.g. `plant_field` with `1e12` seed units) were kept in isolated sessions and never ticked, so downstream invariant effects are explicitly **needs runtime confirmation**.

## Cross-relevance

- `agent-readiness-v2/crops-only-farmer/stage-1-orientation.md:23` (F-17) records broad generated schemas and says validation "now tolerates known aliases"; confirmed, and the permissive dispatch schema is the mechanism.
- `agent-readiness-v2/perennial-orchard-vineyard-farmer/stage-4-yield-path.md:28` — `invokeTool` bypasses the *provider* schema, so `yieldScore` reaches the handler; confirmed for `record_block_yield` (see `schema-coverage.md`).
- `agent-readiness/implementation-status.md:113-116` (Wave A) and `agent-readiness-v2/README.md:19` describe the fallback schema as "closed" — true for the provider view, misleading for dispatch validation.
- Sibling `testing-readiness/adversarial-exploit-farmer/schema-and-aliases.md:11-17,24-25` independently documents the same permissive schema; this audit supplies the 364/13 split and the boundary probe matrix.
