# Findings and fixes (ranked)

Counts: Critical 0, High 0, Medium 1, Low 4 (after the enhancement pass; originally Low 3).

## SCH-01 (Medium) Dispatch schema accepts every tool's keys

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry.ts#validationSchemaFor` (238-257), `VALIDATION_ARG_KEYS` (426-441), assignment at 616-638.
- Why: generated tools validate against the global key union with `additionalProperties: false`, so a wrong-tool key such as `herdId` on `spray_field` passes dispatch while the per-tool provider schema rejects it. Handlers ignore the extra key, so it is silently accepted.
- Exact fix: build `validationInputSchema` properties from `fallbackArgKeysFor(tool.name)` (plus the `allOf` required clauses) instead of the global union; keep the broad union only for genuinely permissive legacy tools.
- Regression: positive - a cross-tool key is rejected with `VALIDATION_ERROR` at its path; negative - every key in the tool's own provider schema still passes.
- Re-verified (source-verified): the substance holds, but citations drifted. `validationSchemaFor` is `registry.ts:242-261`; `VALIDATION_ARG_KEYS` is `:596-611` (not `:426-441`, which is `canonicalizeProviderSchema`); the `validationInputSchema` assignment is `:783-810`. Scope correction: only non-read generated tools get the global union (`:789-808`); read-only generated tools get `aliasExpandedSchema(inputSchema)` (`:789-790`, `:798-799`).
- Improved fix: build the per-tool dispatch schema from the provider schema's own keys (which already include alias spellings via `canonicalizeProviderSchema`/`aliasExpandedSchema`) rather than raw `fallbackArgKeysFor`, because `lat.md/tool-domains.md` notes the global union intentionally tolerates aliases the fallback inventory has not enumerated; a naive per-tool cut would reject valid aliased calls.

## SCH-02 (Low) Attestation ignoredArgs are computed but never disclosed

- Evidence class: source-verified.
- File/symbol: `src/farmbench/runner/tool-validation.ts` (66-94, 111); `src/farmbench/runner/dispatcher.ts` (161-186, 1273-1283).
- Why: `validateToolArgs` returns `ignoredArgs`, but dispatch reads only `ok`; the later guard covers price keys only. `grade`, `moisturePct` and `healthPct` can be silently ignored.
- Exact fix: merge `validatedArgs.ignoredArgs` into the envelope data on success (and rejection), and extend `assertSourceDerivedArgs` or replace it with that merge.
- Regression: positive - a call with `grade` returns `ignoredArgs: ['grade']`; negative - a call without attestations is unchanged.
- Re-verified (source-verified): `tool-validation.ts:66-94`, `:111`, `:139-148`; `dispatcher.ts:1273-1283` (only `ok` is read); `assertSourceDerivedArgs` `:161-186` covers `REJECTED_PRICE_ARG_KEYS` only.

## SCH-03 (Low) Duplicate DRY_RUN_DOMAINS authority

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry.ts` (214-226) and `src/farmbench/tools/input-schema-fallbacks.ts` (317-329).
- Why: two copies of the same set; the fallback export has no importer. Divergence would desynchronize the advertised `dry_run` property from `toolAcceptsDryRun`.
- Exact fix: delete the fallback copy and import the registry set, or move the set to one shared module.
- Regression: positive - a test asserts both schema and `toolAcceptsDryRun` agree for every domain; negative - no behavior change today.
- Correction (source-verified): the duplicate is real at `registry.ts:218-230` and `input-schema-fallbacks.ts:317-329` (identical 11-domain sets), but "the fallback export has no importer" is wrong: `registry/schema-extras.ts:9-13` imports `DRY_RUN_DOMAINS` from `input-schema-fallbacks.ts`, so both copies are live.
- Improved fix: repoint `schema-extras.ts` at the registry copy (or move the set to a leaf module imported by both) before deleting either literal; otherwise the deletion breaks the schema projection.

## SCH-04 (Low) Fallback schemas do not bound string or array sizes

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/input-schema-fallbacks.ts#toolArgSchema` (1408-1431), `TYPED_TOOL_ARGS` (1183-1406).
- Why: untyped keys accept `{ not: { type: 'null' } }` and most typed keys have no `maxLength`/`maxItems`, so oversized strings and arrays pass the boundary.
- Exact fix: apply default `maxLength` (e.g. 2,000) and `maxItems` (e.g. 256) in `toolArgSchema` unless a key declares its own bound, matching the state caps.
- Regression: positive - an oversized `notes` string or `documents` array is rejected; negative - normal-size values pass.
- Re-verified (source-verified): `toolArgSchema` `input-schema-fallbacks.ts:1413-1431` (untyped fallback `:1408-1410`), `TYPED_TOOL_ARGS` `:1183-1406`; e.g. `documents` is `{ type: 'array', items: { type: 'string' } }` with no `maxItems` (`:1207-1211`).

## NEW-01 (Low) `dry_run` is admitted domain-wide but advertised per tool

- Evidence class: source-verified.
- File/symbol: `src/farmbench/tools/registry.ts#toolAcceptsDryRun` (`:233-236`), provider schema `:415-417`, `exportToolSchemas` `:1049-1063`; read-only finance tools at `src/farmbench/tools/registry/finance.ts:953,1017,1508`.
- Why: dispatch admits `dry_run` for every tool in a dry-run domain, and `exportToolSchemas` advertises it for the whole domain, but the provider-facing `inputSchema` omits it for read-only tools. Read-only tools in `finance` therefore accept an unadvertised flag (hand-written schemas without the key behave the same). An agent cannot discover the flag and a schema-driven client will not send it.
- Exact fix: one predicate used everywhere - e.g. `acceptsDryRun(tool) = DRY_RUN_DOMAINS.has(tool.domain) && !isReadTool(tool)` - or explicitly support previews on read tools and always advertise them.
- Regression: positive - for every registered tool, `toolAcceptsDryRun(name)` equals whether the exported descriptor's `inputSchema.properties.dry_run` is present; negative - a read-only finance tool with `dry_run: true` is rejected at `/dry_run` if previews stay mutation-only.

## Enhancement pass summary

| Finding | Disposition |
| --- | --- |
| SCH-01 | Corrected: citations updated (`registry.ts:242-261`, `:596-611`, `:783-810`); scope limited to non-read generated tools; fix improved. |
| SCH-02 | Confirmed at `tool-validation.ts:66-94`, `:111`; `dispatcher.ts:1273-1283`. |
| SCH-03 | Corrected: duplicate confirmed, but the fallback copy has a live importer (`schema-extras.ts:9-13`); fix improved. |
| SCH-04 | Confirmed at `input-schema-fallbacks.ts:1413-1431`. |
| NEW-01 | New: `dry_run` admission versus advertisement mismatch (Low). |
| Counts | confirmed 2, corrected 2, invalidated 0, new 1. |

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-HEAT-SPLIT` - Dome arming (5 hot days) decoupled from per-crop flowering heat-kill. Source: `engine/events.ts; engine/agronomy.ts; engine/calibrated-weather.ts`. Test: `tests/unit/engine/enh-heat-thresholds.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
