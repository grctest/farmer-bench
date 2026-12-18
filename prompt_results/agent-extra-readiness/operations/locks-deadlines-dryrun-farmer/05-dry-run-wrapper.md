# Stage 5 — Dry-run wrapper (`withDryRun`)

**Question:** does `withDryRun` guarantee no live-state mutation during a preview?

**Answer: for the state argument, yes — state and args are deep-cloned and the original state
object is returned. The mutable invocation `context` is passed through unchanged, so the
guarantee is not total.**

## Source-verified mechanism

`src/farmbench/tools/dry-run.ts`:

- `withDryRun(tool)` (`:60–68`) returns a tool whose `invoke` calls `invokeDryRun(tool, state, args,
  context)` when `asRecord(args)['dry_run'] === true`, else the real handler.
- `withDryRunEntries(entries)` (`:71–78`) applies the wrapper to a domain group; `TOOL_REGISTRY`
  uses it only for `DRY_RUN_DOMAINS` (`registry.ts:848–852`).
- `invokeDryRun` (`:27–57`) does `structuredClone(state)` and `structuredClone(args)` (`:34–35`),
  calls `tool.invoke(previewState, previewArgs, context)` on the clone (`:36`), hashes the
  preview state (`:37`), computes sorted top-level `previewChanges` (`:38–46`), and returns
  `{ state, code: result.code, data: preview }` — i.e. the **original** state object, never
  `result.state` from the clone.

Committed artifact `tests/unit/runner/dry-run-safety.test.ts:14–37` exercises `buy_machine`,
`hire_worker`, `place_limit_order`, `borrow_operating_line` with `dry_run: true` and asserts
`result.state === run.state` and an unchanged `stateHash`. (Read as artifact; not executed.)

`lat.md/tool-domains.md:23` matches the implementation ("deep-clones both state and arguments
with `structuredClone`, calls the real handler on the clone, returns the original state").

## Gap

- **F5 [Low]** `invokeDryRun` does not clone or isolate `context` (`:31`, `:36`). `ToolInvocationContext`
  carries mutable seams `gridWorld` and `rollupCache` (`src/farmbench/tools/registry-types.ts:46–54`).
  Today no dry-run-wrapped handler mutates context: the only context-seam writer candidate,
  `tools/registry/grid.ts#liveGridSummary` (`:51–62,102`), reads `gridWorld`/`rollupCache`/`seed`
  and is a read-only `observe` tool (excluded from `DRY_RUN_DOMAINS`). So there is no live leak
  today, but the "no live-state mutation" guarantee relies on handler discipline rather than
  enforcement. Fix: in `invokeDryRun`, pass a context with cloned/omitted mutable seams
  (or assert handlers treat context as read-only and document it).

**Evidence:** source-verified (`dry-run.ts:27–78`, `registry.ts:848–852`,
`registry-types.ts:46–54`, `registry/grid.ts:51–62,102`); committed-artifact for the test.
No runtime probe run.
