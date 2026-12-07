# Stage 6 - Dry-run invoke

Does `invokeDryRun` return a faithful preview without side effects?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `DryRunPreview` fields. |
| Reachable | Yes | Any dry-run-domain tool with `dry_run:true`. |
| Executed | Yes | `dry-run.ts` 27-57. |
| Effective | Yes | Preview state is the clone's result state. |
| Observable | Yes | `previewDigest`, `previewChanges`, `stateChanged`, `code`, `data`. |
| Settled/durable | N/A | Nothing settled. |
| Repeatable | Yes | `canonicalHash` digest. |

## Trace

- **Tool/schema:** the wrapped tool's own schema.
- **Handler:** `tool.invoke(previewState, previewArgs, context)` (36).
- **Engine mutation:** clone only.
- **Persisted state/invariants:** none.
- **Observation/alert:** `previewChanges` = sorted top-level `FarmState` keys whose canonical hash differs (38-46).
- **Ledger/NAV:** not settled; a preview of a sale cannot move cash.
- **Source symbol:** `src/farmbench/tools/dry-run.ts#invokeDryRun`.
- **Evidence class:** source-verified.

## Result

Functional for `state`. The preview is faithful at top-level-section granularity and returns the original state. The context caveat from stage 5 remains.
