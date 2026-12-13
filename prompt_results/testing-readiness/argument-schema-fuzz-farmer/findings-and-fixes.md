# Findings and fixes (ranked)

Counts: **Critical 0, High 0, Medium 6, Low 4.** All findings are source-verified (file:line); runtime **not re-probed** (no dispatcher probe, test suite or model provider authorized). "Accepted today" means the source conditions cannot reject it, proven by inspection.

## FZ-01 (Medium) Provider schema drops camelCase aliases that its required clauses still name

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry.ts#canonicalArgKeys` (276-283), `#withRequiredArgs` (701-738), `#canonicalizeProviderSchema` (423-443), `REQUIRED_TOOL_ARGS` (446-560); alias authority `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES` (274-351).
- Why: alias duplicates are removed from `properties` after the `allOf.anyOf` alternatives were built with both spellings, and the root schema is closed (`additionalProperties: false`, 412). Example `donate`: the `anyOf` offers `neighbourId`, but `neighbourId` is filtered out because `neighbour_id` exists, so a provider that chooses the camel alternative fails validation. The broad dispatch schema still contains both, so provider-visible and dispatch-accepted disagree.
- Exact fix: canonicalize properties before building required clauses (or rewrite alternatives to the surviving spelling), and assert at construction that every key named in `allOf` exists in `properties`.
- Regression: positive - for every tool in `REQUIRED_TOOL_ARGS`, each alternative is a declared property of `exportToolSchemas()`; negative - `donate` still accepts the canonical fields and the dispatch schema accepts both spellings.

## FZ-02 (Medium) Most generated keys are untyped and handlers default wrong types

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/input-schema-fallbacks.ts#toolArgSchema` (1851-1869), `#UNTYPED_TOOL_ARG_SCHEMA` (1846-1848); `src/farmbench/tools/registry-types.ts#stringArg` (208-211), `#numberArg` (409-416); counts over `src/farmbench/tools`: `stringArg(` 433, `numberArg(` 512, `stringArgAny(` 636, `requiredStringArg(` 1, `requiredNumberArg(` 1.
- Why: untyped keys validate as `not: {type:'null'}`, so any JSON type passes the boundary. Handlers overwhelmingly read with default-coercing helpers, so a wrong type silently becomes `''`/`0`/the default. Concrete: `get_profit_levers {focus: 123}` returns the unfiltered list; `manage_harvest action=cart {cartCapacityBu:"big"}` assigns a 250-bu cart; `manage_work_windows {action:'read', fieldId:123}` reads the farm-wide window.
- Exact fix: generate real types/enums for every advertised key (fail closed), or add a boundary rule that a present key with the wrong JSON type is `VALIDATION_ERROR`; make `stringArg`/`numberArg` distinguish absent from invalid and throw `ToolInputError` for invalid.
- Regression: positive - each concrete call above is rejected with a named path; negative - absent optional keys keep their documented defaults and valid calls are unchanged.

## FZ-03 (Medium) Required alternatives test presence, not a usable value

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry.ts#withRequiredArgs` (728-737), `src/farmbench/tools/input-schema-fallbacks.ts#toolArgSchema` (1851-1869).
- Why: `anyOf` uses `required` only, and id keys are `{type:'string'}` without `minLength`. `plant_field {field_id:"", crop:"corn", seed_units:10}` satisfies the clause, then the handler reads `''` and returns a domain error instead of the documented named boundary failure.
- Exact fix: add `minLength: 1` to required id alternatives (and finite-number types to numeric alternatives), or pre-check non-empty/finite values at the boundary.
- Regression: positive - the empty-id call returns `VALIDATION_ERROR` at `/field_id`; negative - non-empty values pass.

## FZ-04 (Medium) Dispatch schema is generated from an uncurated inventory with non-argument tokens

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/input-schema-fallbacks.json` (`all` begins `["Answers","MIXED_FIELD_USE_ZONE_TOOL","NaN","POSITIVE_INFINITY","PPE","ScoutingObservationState",...]`), `src/farmbench/tools/input-schema-fallbacks.ts#ALL_TOOL_ARG_KEYS` (1187-1208), `src/farmbench/tools/registry.ts#VALIDATION_ARG_KEYS` (596-611) and `#validationSchemaFor` (242-261).
- Why: the broad dispatch schema declares every token in the generated inventory as an allowed property. Tokens that are not arguments (`NaN`, `POSITIVE_INFINITY`, `abs`, type names, status words) therefore pass Ajv on generated mutation tools. The ignored-argument policy only inspects keys declared by the provider schema (`tool-validation.ts:157-183`), so an invented key is neither classified nor echoed: it is silently ignored, which is exactly what the policy says must not happen.
- Exact fix: curate the inventory to real handler-argument identifiers (project from `TOOL_ARG_KEYS_BY_NAME` plus audited surfaces), or filter tokens by an identifier allowlist at generation; add a regression that an undeclared key is rejected.
- Regression: positive - `{NaN: 1}` and `{abs: 1}` are rejected by the dispatch schema; negative - all audited handler keys remain expressible.

## FZ-05 (Medium) `get_memory` rejects its own `action` argument

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry/memory.ts#parseMemoryReadQuery` (144-274), `get_memory` invoke (364-410).
- Why: except for `action:'recall'`, the full args record goes to a parser that allows only `section/entry_id/archive/cursor/limit`; a supplied `action` (e.g. `'get'`, the tool's own action) is reported as an unsupported field and returned as `MEMORY_SCHEMA_VIOLATION`.
- Exact fix: accept and ignore a known `action` value in the read parser (or strip it before the call), keeping unknown fields rejected.
- Regression: positive - `get_memory {action:'get'}` returns the default page; negative - `{bogus:1}` still returns `MEMORY_SCHEMA_VIOLATION` naming `bogus`.

## FZ-06 (Medium) Conflicting snake/camel duplicates silently lose one value

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` (358-405); auto-echo limited to price keys in `src/farmbench/runner/dispatcher.ts#assertSourceDerivedArgs` (162-188).
- Why: when both spellings are present and the camel value is valid, the snake value is not mirrored, not removed, not rejected and not echoed. The handler reads one spelling; the other is silently discarded. Example: `{neighbour_id:'N-1', neighbourId:'N-2'}`.
- Exact fix: reject conflicting duplicates with `VALIDATION_ERROR` naming both keys (preferred), or echo the discarded one in `ignoredArgs`.
- Regression: positive - conflicting duplicates are rejected/echoed; negative - equal duplicates and single-spelling calls are unchanged.

## FZ-07 (Low) Dry-run is advertised, accepted and dispatched inconsistently

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry.ts#toolAcceptsDryRun` (233-236), `DRY_RUN_DOMAINS` (218-230), `#exportToolSchemas` (1085-1099), `#fallbackInputSchema` (415-417); `src/farmbench/runner/tool-validation.ts#validateToolArgs` (292-304); `dispatcher.ts` dry-run gate (1130-1147).
- Why: acceptance is domain-only. `exportToolSchemas` advertises `dry_run` on read-only tools in those domains, `fallbackInputSchema` omits it from their validation schema, and Ajv (`additionalProperties: false`) then rejects it. So the same flag is advertised, accepted by `toolAcceptsDryRun`, and refused by schema validation.
- Exact fix: derive `acceptsDryRun` from the actual schema and `readOnly`, or add `dry_run` to every validation schema for the domain; keep one authority.
- Regression: positive - a read-only tool in a dry-run domain either advertises and accepts `dry_run` or does neither; negative - mutation previews are unchanged.

## FZ-08 (Low) Generated array/enum/range bounds are incomplete

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/input-schema-fallbacks.ts#toolArgSchema` (1851-1869), `TYPED_TOOL_ARGS` (1621-1844), `NUMERIC_KEY_SUFFIX` (1432-1433).
- Why: `*Ids` arrays are `{type:'array', items:{type:'string'}}` with no `maxItems`; numeric keys usually get `{type:'number'}` with no minimum/maximum; enum-like keys are untyped unless a handler check exists. Oversized arrays are bounded only by the 64 KiB payload and handler caps; out-of-range numbers reach the handler.
- Exact fix: generate `maxItems` from the handler caps, minimum/maximum from the published domain bounds, and `enum` for closed vocabularies; where unknown, keep the handler check but return `ToolInputError` rather than a raw `RangeError`.
- Regression: positive - an over-cap array and a negative acres value are rejected at the boundary; negative - cap-sized arrays and in-range values pass.

## FZ-09 (Low) Duplicate literal in `TOOL_RESULT_CODES`

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES` (146-661).
- Why: `'HERBICIDE_CARRYOVER_HIGH'` appears twice. Set membership is unaffected, but the tuple is advertised as generated and the duplicate proves it is not deduped, which can mask a later accidental removal.
- Exact fix: dedupe in the generator and assert sorted uniqueness in the boundary inventory test.
- Regression: positive - `new Set(TOOL_RESULT_CODES).size === TOOL_RESULT_CODES.length`; negative - `isKnownToolCode('HERBICIDE_CARRYOVER_HIGH')` stays true.

## FZ-10 (Low) Doc says legacy codes stay unnormalized; the envelope normalizes them

- Evidence class: source-verified.
- File/symbol: `lat.md/tool-domains.md:39` vs `src/farmbench/runner/dispatcher.ts#envelope` (687-707).
- Why: `envelope` calls `canonicalToolCode(code)` on every result and emits the canonical code, retaining the raw one as `rawCode`. The doc claims the dispatcher leaves legacy codes on the wire.
- Exact fix: correct the doc sentence.
- Regression: documentation-only; assert `UNKNOWN_TOOL` surfaces as `NOT_FOUND` with `rawCode:'UNKNOWN_TOOL'`.

## Verified strengths (no finding)

- The guard order is complete and each early rejection is a structured envelope, never a throw (`invokeToolCore`, 1008-1629).
- `ToolEnvelope` narrowing is sound and `toolStatusForCode` keeps queued/partial outcomes successful.
- `classifyToolError` preserves the agent-vs-harness boundary for typed errors, and `requireToolResultCode` refuses unregistered handler codes.
- Hand-written clock schemas validate every optional argument; VRA validates a bounded per-zone batch before mutating; `get_document` distinguishes missing, unknown and unavailable-catalog cases.
- `normalizeToolArgKeys` never deletes a key, never overwrites a valid camel value and allocates nothing when nothing mirrors.
