# Schema and boundary

How the provider-facing schema and the dispatch schema are built, and where they disagree. Result: **partially functional** (`FZ-01`, `FZ-03`, `FZ-06`, `FZ-07`).

Docs: [[tool-domains#Tool domains#Schema fallbacks]], [[tool-domains#Tool domains#Ignored argument policy]], [[tool-domains#Tool domains#Argument normalization]], [[tools#Agent tools#Tool registry]], [[tools#Agent tools#Tool contracts and perception]], [[error-model#Error model#Validation boundaries]].

## Construction

`src/farmbench/tools/registry.ts#TOOL_REGISTRY` (787-848):

- Per-domain entries are sorted by fractional `order` and dry-run-wrapped for `DRY_RUN_DOMAINS` (218-230, 787-795).
- A hand-written `inputSchema` is kept and extended by `withDeclaredRequiredArgs` (747-783); otherwise `fallbackInputSchema` (390-420) is generated from the fallback inventory and extended by `withRequiredArgs` (701-738).
- `canonicalizeProviderSchema` (423-443) then drops alias duplicates from the provider view.
- `validationInputSchema` is the dispatch view: generated mutation tools get the broad domain schema `validationSchemaFor(domain, true)` (242-261), read tools get the alias-expanded provider schema, hand-written tools get an alias-expanded copy (811-846).
- `TOOL_BY_NAME` fails construction on duplicates (851-860); phase indexes are precomputed (883-899); `installRegisteredToolNames` + `assertRegisteredToolsInstalled` fail closed at load (873-875).

## `FZ-01` (Medium) Provider schema drops camelCase aliases that required clauses still name

- File/symbol: `canonicalArgKeys` (276-283), `withRequiredArgs` (701-738), `canonicalizeProviderSchema` (423-443); table `REQUIRED_TOOL_ARGS` (446-560).
- Why: `canonicalArgKeys` keeps the snake spelling and drops the camel one when both exist. `withRequiredArgs` builds `allOf.anyOf` alternatives naming **both** spellings. `canonicalizeProviderSchema` runs afterwards and filters the property table, so a required alternative can name a property absent from `properties`. With root `additionalProperties: false` (412), a provider that sends the camel alternative the schema itself offers fails validation.
- Concrete: `donate` requires one of `['neighbourId','neighbour_id','recipient']` (449). Both `neighbourId` and `neighbour_id` are added to properties, then `neighbourId` is dropped by `canonicalArgKeys` because `TOOL_ARG_ALIASES.neighbour_id === 'neighbourId'` (`registry-types.ts:283`). The published schema lists `neighbour_id`/`recipient` but its `anyOf` still lists `neighbourId`. The broad dispatch schema `validationInputSchema` does contain both (`VALIDATION_ARG_KEYS` includes the required groups, 596-611), so dispatch accepts `neighbourId` while the provider schema rejects it.
- Exact fix: canonicalize the property table **before** building required clauses (or rewrite the `anyOf` alternatives to the surviving canonical spelling), and add a construction-time assertion that every key named in `allOf` exists in `properties`.
- Regression: positive - for every tool in `REQUIRED_TOOL_ARGS`, each alternative is declared in the provider schema; negative - `exportToolSchemas()` for `donate` still lists the canonical fields and the dispatch schema still accepts both spellings.

## `FZ-03` (Medium) Required alternatives test presence, not a usable value

- File/symbol: `withRequiredArgs` (728-737), `toolArgSchema` (1851-1869), `hasValidArgShape` (`tool-validation.ts:353-357`).
- Why: the `anyOf` clauses use JSON-Schema `required` only. Id-like generated keys are `{ type: 'string' }` with no `minLength`, so `{field_id: ""}` satisfies the alternative and the type. The handler then reads `stringArgAny` → `''` and returns a domain `UNKNOWN_*`/`VALIDATION_ERROR` instead of a named boundary path. The doc claims an incomplete empty call fails as `VALIDATION_ERROR` with a named path (`tool-domains.md:51`).
- Concrete: `plant_field` requires `['field_id','fieldId']`, `['crop','cropId','crop_id']`, `['seed_units','seedUnits']` (450-454).
- Exact fix: give required id alternatives `minLength: 1` (and required numeric alternatives a finite-number type), or add a boundary pre-check that a required alternative is a non-empty string / finite number.
- Regression: positive - `plant_field {field_id: "", crop: "corn", seed_units: 10}` returns `VALIDATION_ERROR` at `/field_id`; negative - non-empty values pass the boundary.

## `FZ-06` (Medium) Conflicting snake/camel duplicates silently lose one value

- File/symbol: `normalizeToolArgKeys` (`registry-types.ts:358-405`).
- Why: when both spellings are present and the camel value is a non-empty string or finite number, the snake value is neither mirrored nor rejected nor echoed; the key stays in the record and the handler reads whichever spelling it prefers. No `ignoredArgs` entry is produced (the dispatcher auto-echoes only rejected price keys, `dispatcher.ts:162-188`).
- Concrete: `{neighbour_id: 'N-1', neighbourId: 'N-2'}` → handler `stringArgAny(input,'neighbourId','neighbour_id',...)` reads `N-2`; `N-1` is discarded silently.
- Exact fix: when both are present with different values, return a `VALIDATION_ERROR` naming both keys (preferred), or echo the discarded spelling in `ignoredArgs`.
- Regression: positive - conflicting duplicates are rejected (or echoed); negative - equal duplicates and single-spelling calls are unchanged.

## `FZ-07` (Low) Dry-run is advertised, accepted and dispatched inconsistently

- File/symbol: `toolAcceptsDryRun` (`registry.ts:233-236`), `DRY_RUN_DOMAINS` (218-230), `exportToolSchemas` (1085-1099), `fallbackInputSchema` (415-417), `validateToolArgs` (`tool-validation.ts:292-304`), dispatcher dry-run gate (1130-1147).
- Why: acceptance is decided by **domain only**, so every tool in the eleven dry-run domains "accepts" the flag. `exportToolSchemas` adds the `dry_run` property to every such tool including read-only ones; `fallbackInputSchema` deliberately omits it from read-only generated schemas. For a read-only generated tool in a dry-run domain, the provider schema advertises `dry_run`, `toolAcceptsDryRun` returns true, but Ajv validates against `validationInputSchema = aliasExpandedSchema(inputSchema)` (no `dry_run`, `additionalProperties: false`) and rejects it. The docs only discuss the `observe` exclusion.
- Exact fix: derive `acceptsDryRun` from the actual schema (`tool.inputSchema.properties.dry_run !== undefined` and `tool.readOnly !== true`), or add `dry_run` to every validation schema for the domain; keep one authority.
- Regression: positive - a read-only tool in a dry-run domain either advertises and accepts `dry_run` or does neither; negative - mutation tools keep the preview.

## Aliases and mixed case

`TOOL_ARG_ALIASES` (`registry-types.ts:274-351`) is mostly generated from the fallback inventory plus a curated list. `normalizeToolArgKeys` mirrors only non-empty strings and finite numbers, never overwrites a valid camel value and never deletes the snake key. Mixed-case keys (`Field_ID`, `FIELD_ID`) have no branch: closed schemas reject them (`additionalProperties: false`), and broad dispatch schemas may accept them as unknown-but-listed keys only if the exact spelling happens to be in the inventory (it is not), otherwise Ajv rejects. Expected outcome: predictable `VALIDATION_ERROR`, not a crash - acceptable, but worth stating in the tool contract.

## Dry run

`withDryRun`/`invokeDryRun` (`tools/dry-run.ts`) deep-clone state and args, run the real handler on the clone and return the original state with a `DryRunPreview` (digest, changed top-level sections, `stateChanged`). `rest_until_fit` refuses the flag explicitly. This part is sound; the advertisement mismatch is `FZ-07`.
