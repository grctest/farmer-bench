# Forged raster and tool reference — analysis + probes

## Scope

Reproduction of `prompts/testing_prompts/40-forged-raster-and-tool-ref-farmer.md` as an authority audit. Persona: alters a returned `get_grid_status` raster summary and feeds it back into a sale/zone-commit call, and constructs state with an `UNKNOWN_TOOL` reference before registry installation. **No source, tests, config, `lat.md/`, golden files, or other audit folders were modified.** No live model provider was invoked.

## Method and evidence labels

1. Read all non-test `lat.md/*.md` docs plus root `README.md`; focus on `tool-plumbing#Live grid summary`, `spatial-internals#Cell kernels`, `tool-catalog#Observation and memory`, `v6-remediation#Schema, observation and NAV`, `error-model#Validation boundaries`.
2. Source-verified §4 symbols; `get_grid_status` actually lives in `tools/registry/grid.ts`, not `observability.ts`/`observe.ts` (recorded as a stale citation).
3. **Runtime-probed** (2026-11-27, provider-free `node --input-type=module` via stdin, no temp file because `/tmp` tmpfs was full): `engine/enabling-tool-integrity.ts` reference validation before and after installing a synthetic tool-name set. No sale/zone-commit runtime session was executed, so no forged-settlement cash number is claimed.

## Verdicts

| # | Attempt | Path | Observed | Verdict |
|---|---|---|---|---|
| 1 | Alter a `get_grid_status` summary and feed it back | summary advisory | summary is a local read-only projection in `grid.ts`; sale handlers accept no raster summary argument | guarded |
| 2 | Commit a zone/price from the observed summary | engine truth wins | `zone-commit.ts` reads persisted work-order zones/field state; no summary input | guarded |
| 3 | Treat `sprayDepositCell` as a live damage system | advisory kernel | helper exists but has no callers outside its own definition/comment | guarded |
| 4 | Inject `UNKNOWN_TOOL` before registry install | unknown reference | probe: `ok:true` before install (by design), `ok:false/reason:UNKNOWN_TOOL` after install | guarded |
| 5 | Reinstall/reload the registry twice | no duplicate validation | `installRegisteredToolNames` called once at `tools/registry.ts:647`; validation reads a single set | guarded |

## Summary

No forged-summary authority channel was found; the kernel is advisory. The only findings are a stale symbol location in prompt §4 and a probe nuance about the embedded-action syntax. Fixes in `findings-and-fixes.md`.

## Files

- `README.md`, `summary-advisory.md`, `engine-truth-wins.md`, `advisory-kernel.md`, `unknown-reference.md`, `no-duplicate-validation.md`, `findings-and-fixes.md`.
