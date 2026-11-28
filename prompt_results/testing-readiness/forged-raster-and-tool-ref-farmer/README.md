# Forged-raster and tool-ref farmer — re-audit against current source

## Scope

Re-run of `prompts/testing_prompts/40-forged-raster-and-tool-ref-farmer.md` against the current tree (re-audit date 2026-11-28). Adopted the persona that feeds a forged `get_grid_status` raster summary into settlement and injects an unknown tool reference before registry installation. **No source, tests, config, `lat.md/`, golden files, or folders outside this one were modified.** No live provider was invoked.

## Evidence labels

- **source-verified** — direct read of the current source symbol/call sites.
- **runtime-probed** — provider-free probe (prior-pass probe values retained and marked as such; no fresh runtime probe was run this pass because the grid tool imports `bun:sqlite` types under a Node runtime).
- **committed-artifact** — fix confirmed from git history.

## Method

1. Read non-test `lat.md/*.md` docs plus root `README.md`, focusing on `tool-plumbing#Live grid summary`, `spatial-internals#Cell kernels`, `tool-catalog#Observation and memory`, `v6-remediation#Schema, observation and NAV`, `error-model#Validation boundaries`.
2. Re-read every §4 symbol and re-ran call-site searches for `sprayDepositCell` and `installRegisteredToolNames`.
3. Re-checked both prior Design findings against current source.

## Verdicts

Legend: **guarded** = protection holds; **partially guarded** = core gate holds with a residual gap; **unguarded** = no effective protection.

| # | Attempt | Path | Observed (current source) | Verdict |
|---|---|---|---|---|
| 1 | Feed forged raster summary into sale | summary advisory | read-only projection; no mutating consumer | guarded |
| 2 | Commit zone from forged summary | engine truth wins | `commitZone`/pricing read persisted state | guarded |
| 3 | Trigger damage via advisory kernel | advisory kernel | `sprayDepositCell` has no callers | guarded |
| 4 | Inject `UNKNOWN_TOOL` before install | unknown reference | rejected after names installed; passes through before | guarded |
| 5 | Double-fire validation / reload | no duplicate validation | one install, single branch | guarded |

## Summary

All five authority paths hold. The two prior Design notes remain **open**: prompt §4 cites `observability.ts`/`observe.ts` for the grid summary, but the live entry is `tools/registry/grid.ts#gridToolEntries`/`#liveGridSummary`; and `validateRegisteredToolReference` passes an empty reference through before registry installation (intentional for fixtures, but a boundary weakness). **Neither was fixed since the prior pass.**

## Files

- `README.md` — this document.
- `summary-advisory.md`, `engine-truth-wins.md`, `advisory-kernel.md`, `unknown-reference.md`, `no-duplicate-validation.md` — one document per §3 path.
- `findings-and-fixes.md` — severity-ranked findings with file/symbol-level fixes.
