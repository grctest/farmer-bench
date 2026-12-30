# 4. Dry-run support — `toolAcceptsDryRun` gates which tools can be previewed

**Question:** does `toolAcceptsDryRun` gate which tools can be previewed?

**Verdict:** mostly. The gate is live and matches schemas exactly, but one tool declares a dry-run flag that the registry overwrites, and the allowlist is duplicated in two modules.

## Documented contract

- `lat.md/tool-domains.md#Dry run` (line 19) — `DRY_RUN_DOMAINS` enables wrapping for eleven domains; `toolAcceptsDryRun` decides admission by the tool's domain; the read-only `observe` domain is excluded; both the dispatcher guard and `validateToolArgs` reject `dry_run` on other tools with `VALIDATION_ERROR` at `/dry_run`.
- Same section names `rest_until_fit` as a tool that explicitly refuses the flag.

## Source trace (live callers)

- `DRY_RUN_DOMAINS` (private copy) at `src/farmbench/tools/registry.ts:236-248`; used by `toolAcceptsDryRun` (`registry.ts:252`), schema injection (`registry.ts:275`, `474`), and wrapping (`registry.ts:887-888`).
- Second copy exported from `src/farmbench/tools/input-schema-fallbacks.ts:391-403`; used by `src/farmbench/tools/registry/schema-extras.ts:7,32`.
- Admission consumers: dispatcher guard `dispatcher.ts:1248`; validation `tool-validation.ts:259-261` (accepts `tool.acceptsDryRun === true || toolAcceptsDryRun(tool.name)`).
- Wrapping site: `TOOL_REGISTRY` construction at `registry.ts:887-893` sets `acceptsDryRun = DRY_RUN_DOMAINS.has(wrapped.domain)`, overwriting any per-tool declaration.

## Runtime evidence (`seed: "1"`)

From `probes/probe-dry-run.seed1.out`:

- `toolCount: 526`, `domainAdmittedCount: 352`, `schemaAdvertisedCount: 352`, `mismatches: []` — for every registered tool, `toolAcceptsDryRun(name) === schema advertises dry_run === tool.acceptsDryRun`.
- `get_observation` + `dry_run: true` → `code: "VALIDATION_ERROR"`, issue `{path: "/dry_run", message: "dry_run is not supported for this tool"}` (observe domain excluded).
- `deliver_to_coop` + `dry_run: true` → `code: "VALIDATION_ERROR"` at `/dry_run`; `findTool('deliver_to_coop')?.acceptsDryRun === false` even though `src/farmbench/tools/registry/community.ts:522` declares `acceptsDryRun: true`.
- `findTool('rest_until_fit')` is `undefined` (`restUntilFitPresent: false`).

## What works

- The dispatcher gate is effective: an agent cannot preview a tool outside the allowlist, and schema advertisement and runtime rejection agree for all 526 tools.
- The 11-domain set is small and protected by `tests/unit/tools/registry-contract-parity.test.ts` (4 tests) plus `tests/unit/runner/dry-run-safety.test.ts` (1 test); the focused run reported 5 pass, 0 fail, 1,084 assertions.

## What is broken or missing

- **F3:** `deliver_to_coop` declares `acceptsDryRun: true` in source (`community.ts:516-522`) with a comment claiming the isolated preview is safe, but `registry.ts:893` overwrites `acceptsDryRun` with the domain-only boolean and `dispatcher.ts:1248` uses the domain-only `toolAcceptsDryRun`, so the declaration is dead and the preview is refused. Meanwhile `tool-validation.ts:260` honours the declaration, so the validation and dispatch gates disagree *before* the registry rewrite.
- **F6:** `DRY_RUN_DOMAINS` exists twice (`registry.ts:236`, `input-schema-fallbacks.ts:391`). They happen to match today; a one-sided edit would desynchronise schema advertisement from dispatch rejection.
- **F7:** the docs name `rest_until_fit` as the explicit exception, but the tool is absent from the registry. The doc claim is stale.

## Fixes

- Make admission `DRY_RUN_DOMAINS.has(tool.domain) || tool.acceptsDryRun === true` everywhere (`registry.ts:252`, `893`, dispatcher guard), so `deliver_to_coop` previews as declared — or delete the dead declaration and comment (F3).
- Export a single `DRY_RUN_DOMAINS` from `input-schema-fallbacks.ts` and import it in `registry.ts` (F6).
- Update `lat.md/tool-domains.md:25` and `lat.md/tool-catalog.md:97` to drop `rest_until_fit` or restore the tool (F7).

## Evidence classes

- `docs-verified`, `source-verified`, `runtime-probed` (`probes/probe-dry-run.seed1.out`), `test-verified` (`tests/unit/tools/registry-contract-parity.test.ts`).
