# Stage 5 - Dry-run wrapper

`src/farmbench/tools/dry-run.ts#withDryRun` (`dry-run.ts:69`) and `withDryRunEntries` (`:81`).

## How the guarantee is built

- `withDryRun` intercepts only `args.dry_run === true` and delegates to `invokeDryRun`; otherwise the original handler runs.
- `invokeDryRun` (`dry-run.ts:27`) does `structuredClone(state)` and `structuredClone(args)`, calls the real handler on the clones, and returns `{ state, code, data: preview }` - the **original** state reference is returned, so the dispatcher stores no preview mutation.
- Registry construction wraps only dry-run-domain tools (`registry.ts:791-796`).

## What works

For pure handlers this is a real no-live-mutation guarantee: the dispatcher receives `nextState === session.run.state` and never commits preview output.

## What is missing (latent)

- The `context` argument is **not** cloned: `invokeDryRun` passes the dispatcher's `ToolInvocationContext` through unchanged (`dry-run.ts:37`), and that context carries `gridWorld`, `rollupCache`, `db` and `runId` (`dispatcher.ts:1458-1474`; `tools/registry-types.ts:51-52`). A dry-run handler that mutated the grid world or wrote through `context.db` would leak into live state. Today no dry-run-domain handler reads those members (only `get_grid_status` reads `gridWorld`, and `observe` is not dry-runnable), so this is a latent seam - finding F4.

## Fix

Pass a preview context that omits `db`/`runId` and hands the handler a cloned `GridWorld`, or assert in `invokeDryRun` that a preview handler never mutates context-owned resources.
