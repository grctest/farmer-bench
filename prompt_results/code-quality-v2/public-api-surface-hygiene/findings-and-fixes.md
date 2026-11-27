# Findings and fixes — public API surface hygiene

Severity-ranked; every fix is prose, none applied. **[S]** source-verified, **[R]** runtime-probed.

## F1 — Medium **[S]** Ops-surface deletion can ship unnoticed

**Location**: `scripts/check-api-barrels.ts:29-47` checks `opsExtra` only (ops names absent from root); `scripts/generate-api-manifest.ts#manifest` imports only `index.ts`.

Because `public/runner.ts` and siblings are aliases of the `ops-*` facets, a symbol removed from `ops-surface.ts` can remain present at the root and in the manifest, so neither gate notices the CLI surface shrinking.

**Fix**: add a reverse-set assertion in `check-api-barrels.ts` for ops-facing names absent from `ops-surface.ts`, or declare an expected ops export list and assert equality. Keep the check read-only. Re-run `api:barrels` and `release-check`.

## F2 — Medium **[S]** Provider schema is closed; dispatch schema is open for some generated tools

**Location**: `src/farmbench/tools/registry.ts:614` (`validationSchemaFor(wrapped.domain)` defaults `closed = false`); `#validationSchemaFor` (lines 234-253); `runner/tool-validation.ts#validateToolArgs:54`; `#exportToolSchemas:824-830` comment.

Agent tools without required args validate against an open schema at dispatch (`additionalProperties` absent) while their provider-visible `inputSchema` is closed (`fallbackInputSchema`, line 263). The comment claiming every non-placeholder tool has a closed schema is accurate only for the provider projection.

**Fix (docs-only, no behavior change)**: scope the comment to provider projection. If parity is desired, pass `closed = true` at line 614 as a separate behavior-changing request with argument-schema test updates — do not bundle it into this hygiene pass.

## F3 — Low **[S]** Stale counts and router descriptions in three doc passages

- `lat.md/code-quality-improvements.md#Public API`: "1007 runtime exports" → **1008**.
- `lat.md/api-barrels.md:13`: "fourteen public facets" → **eleven** (`index.ts` lines 4-14).
- `lat.md/public-api.md:7`: "two routers" → root, engine-only, operational routers (plus `public/ops.ts`).

**Fix**: reword prose only; preserve existing `[[...]]` links and re-run `node_modules/.bin/lat check`.

## F4 — Info **[S]** No internal leak; discriminated envelope intact

`index.ts` exports only `public/*`; all 19 public barrels use named re-exports; no internal primitive (`ProviderSemaphore`, `commitSessionPhase`, `canonicalStringifyCached`, `sharedAjv`) appears in `api-manifest.json`. `dispatcher.ts#ToolEnvelope` / `#ToolFailureData` / `#isSuccessfulEnvelope` / `#isFailedEnvelope` are correct. No fix.

## F5 — Info **[R]** Gate blockers outside scope

`bun run check` stops at `file-size` (audit artifacts under `prompt_results/` treated as source; two unrelated one-line source growths) and `bun run cycles` reports a 71-module engine cycle. Full `bun test` exceeded the 600 s harness timeout. `api:check`, `api:barrels`, `types`, `arch`, `unused-exports`, `release-check`, and `lat check` all pass. No repository file was modified.
