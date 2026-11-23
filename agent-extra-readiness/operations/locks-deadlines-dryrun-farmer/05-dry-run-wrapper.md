# Stage 5 — Dry-run wrapper

## Question

Does `withDryRun` guarantee no live-state mutation during a preview?

## Intended contract (docs)

`lat.md/tool-domains.md#Dry run:17`: "[[src/farmbench/tools/dry-run.ts#withDryRun]] wraps a tool ... [[src/farmbench/tools/dry-run.ts#invokeDryRun]] runs the preview without touching farm state". `lat.md/design-decisions.md#Immutable state` (lines 19-23) says state spreads into new objects and caches are keyed by state identity, so a clone-based preview is safe.

## What works

- The ordinary path is correct. `withDryRun` (`dry-run.ts:60-68`) returns a wrapper that, only when `asRecord(args)['dry_run'] === true`, delegates to `invokeDryRun`; otherwise it calls the original handler. `withDryRunEntries:71-78` is applied by the registry at `registry.ts:364-366` to all ten dry-run domains, so the wrapper is genuinely live, not a published helper with no caller.
- The `--seed 1` dispatcher probe previews `plant_field` with `dry_run:true`: result `ok:true`, `data.dryRun:true`, `stateChanged:true`, `previewChanges:['finance','ledger','workOrders']`; the live state hash was unchanged, `workOrders` stayed 0, and `JSON.stringify(state)` contained no `dry_run` key. A subsequent live call moved workOrders 0→1 and changed the hash — the preview did not pre-apply the mutation.
- `invokeDryRun` returns `{ state, code, data: preview }` with the *original* state object (`dry-run.ts:56`), so even a caller that ignores the preview cannot accidentally adopt the cloned state. The direct probe confirmed `returnedStateIsInput: true`.
- The dispatcher also skips owner-exposure side effects for previews: `if (result.code === 'OK' && asRecord(args)['dry_run'] !== true)` at `dispatcher.ts:1369`.

## What is broken or missing for an AI agent

- **A dispatcher-level bypass defeats the wrapper for `rest_until_fit`.** The tool is in the `labor` domain, so `toolAcceptsDryRun('rest_until_fit') === true` and it is wrapped; but `invokeToolCore` short-circuits at `dispatcher.ts:1263-1294` *before* `tool.invoke` (line 1308), so `withDryRun` never sees the call. The branch calls `advanceSleepDays` unconditionally and returns an ordinary `OK` envelope with owner-recovery guidance — no `dryRun` flag, no preview digest. Constructed-injury `--seed 1` probe: `dry_run:true` moved the clock from day 1/tick 0 to day 4/tick 12 and changed the state hash, identically to `dry_run:false`. This is finding F1 and directly falsifies the guarantee under audit.
- A minor latent seam: `invokeDryRun` clones `state` and `args` but passes `context` by reference (`dry-run.ts:36`). The context carries `gridWorld` and `rollupCache` (`registry-types.ts:30-39`); today no handler writes them (source scan found only reads in `observability.ts:427-453`), so no live mutation was observed, but the guarantee is not structural.

## Fix

1. Add `asRecord(args)['dry_run'] !== true` to the `rest_until_fit` short-circuit at `src/farmbench/runner/dispatcher.ts:1263`; on a preview, return a `DryRunPreview` built from a cloned state (or the same shape used by the `advance_one_day` preview at `:1173-1185`) without calling `advanceSleepDays`.
2. If a preview of `rest_until_fit` should be supported, give it a real handler in the registry and let `withDryRun` wrap it instead of special-casing in the dispatcher.
3. Clone or freeze the non-state context members (`gridWorld`, `rollupCache`) in `invokeDryRun`, or document that previews may mutate run-scoped grid caches.

## Evidence citations

`src/farmbench/tools/dry-run.ts#withDryRun:60-68`, `#withDryRunEntries:71-78`, `#invokeDryRun:27-57`; `src/farmbench/tools/registry.ts:364-366`; `src/farmbench/runner/dispatcher.ts:1263-1294`, `:1308`, `:1369`; `src/farmbench/tools/registry-types.ts#ToolInvocationContext:30-39`; probes `probe-dryrun.final.out` (`directPreview`, `dispatcherPreview`, `liveAfterPreview`), `probe-dryrun-mutation.final.out`.
