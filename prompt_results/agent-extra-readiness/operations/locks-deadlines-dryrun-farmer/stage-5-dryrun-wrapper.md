# Stage 5 - Dry-run wrapper

Does `withDryRun` guarantee no live-state mutation during a preview?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | Wrapper installed on every entry in a dry-run domain. |
| Reachable | Yes | Triggered by `args.dry_run === true` (`dry-run.ts`, 64). |
| Executed | Yes | `invokeDryRun` on preview. |
| Effective | Partial | `state` and `args` are cloned; `context` is passed by reference. |
| Observable | Yes | `DryRunPreview` in `data`. |
| Settled/durable | N/A | Original state returned. |
| Repeatable | Yes | Deterministic given state. |

## Trace

- **Tool/schema:** wrapped `ToolDefinition`.
- **Handler:** `withDryRun.invoke` (`dry-run.ts`, 60-68).
- **Engine mutation:** handler runs against `structuredClone(state)` (`invokeDryRun`, 34).
- **Scheduler/Night caller:** not run in preview.
- **Persisted state/invariants:** original state returned untouched (`dry-run.ts`, 56).
- **Observation/alert:** `DryRunPreview` (`dry-run.ts`, 13-23).
- **Source symbol:** `src/farmbench/tools/dry-run.ts#withDryRun`.
- **Evidence class:** source-verified.

## Result

Partial. The state guarantee holds by construction: the handler receives the clone and the wrapper returns the original `state`. The context object, however, is shared: `invokeDryRun(tool, state, args, context)` forwards `context` unchanged (36), and the dispatcher's context carries mutable `gridWorld`, `rollupCache` and `db` (`dispatcher.ts`, 1438-1454). A dry-runnable handler that writes to those would mutate live session state. The only `context.gridWorld` reader, `get_grid_status` (`tools/registry/grid.ts`, 48-90), is observe-domain and not dry-runnable, so no live exploitation was found (finding F10-1).
