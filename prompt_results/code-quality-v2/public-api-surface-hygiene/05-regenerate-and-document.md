# Step 5 — Regenerate and document (proposed, not applied)

**No regeneration was performed.** Read-only verification instead: the manifest was rebuilt in memory with `scripts/generate-api-manifest.ts#manifest` logic and compared byte-for-byte to the checked-in file — identical (1,008 exports, fingerprint `f26148c9…b93c4f`).

## Documentation drift to fix

1. `lat.md/code-quality-improvements.md#Public API` bullet: "generated manifest pins 1007 runtime exports" → **1008**.
2. `lat.md/api-barrels.md:13`: "re-exports fourteen public facets" → **eleven** (matches `index.ts` lines 4-14 and `public-api.md:15`).
3. `lat.md/public-api.md:7`: "the two routers" → "the root, engine-only, and operational routers" (there are four public entry points including `public/ops.ts`).

All three are prose-only edits; any `[[src/...#symbol]]` links in those passages remain valid and were not changed.

## Gate to strengthen (proposal)

`scripts/check-api-barrels.ts` currently flags only ops names **missing from root**. Add the reverse set (root names that are ops-facing but absent from `ops-surface.ts`) or assert a declared ops export list, so a CLI-surface deletion fails review. This is structural, not a value/hash change.

## Schema-closure claim to reconcile

`tools/registry.ts#exportToolSchemas:824-830` comments that every non-placeholder tool has a closed provider schema — **true** for `inputSchema` (which derives from `fallbackInputSchema` with `additionalProperties: false`). But dispatch validation uses `tool.validationInputSchema ?? tool.inputSchema` (`runner/tool-validation.ts#validateToolArgs:54`), and generated tools without required args get `validationSchemaFor(wrapped.domain)` with `closed = false` (`registry.ts:614`), i.e. **open** at dispatch. Reword the comment to scope the claim to provider projection, or pass `closed = true` at line 614 if parity is intended (behavior change — needs a separate authorized pass).

## Version constants

No constant change is warranted: `VERSION`, `ENGINE_VERSION`, `SCHEMA_VERSION`, `TOOL_SCHEMA_VERSION` are stable and match `release-manifest.json` as checked by `bun run release-check` (exit 0).
