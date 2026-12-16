# Stage 5 — Dry-run wrapper

Question: does `withDryRun` guarantee no live-state mutation during a preview?

## What works

- **source-verified** `tools/dry-run.ts#withDryRun` returns a tool whose `invoke` checks
  `asRecord(args)['dry_run'] === true` and routes to `invokeDryRun(tool, state, args, context)`,
  otherwise calls the original (`dry-run.ts:62-72`).
- **source-verified** `invokeDryRun` calls `structuredClone` on both `state` and `args` before
  invoking, so the handler cannot reach the caller's objects (`dry-run.ts:27-40`).
- **source-verified** tools receive `context` un-cloned, but `ToolInvocationContext` fields are
  declared `readonly`.

## Gaps

- `context.gridWorld` and `context.rollupCache` are mutable engine objects behind readonly
  properties (`registry-types.ts:52-54`); a dry-run handler that wrote through them would leak.
  Today the grid tools only read them (`tools/registry/grid.ts:54-97`), so this is a latent
  contract gap, not a live bug.
- `structuredClone` drops prototypes: a state carrying a class instance (e.g. a custom ledger
  helper) would preview a plain object. FarmState is plain data today.

## Fix

- Pass a frozen/cloned context (or omit `gridWorld`/`rollupCache`) into dry runs, and assert the
  preview state has no prototype-bearing members.
