# Stage 4 - Dry-run support

Does `toolAcceptsDryRun` gate which tools can be previewed?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | Tool schemas advertise `dry_run` for included domains (`registry.ts`, 252, 270). |
| Reachable | Yes | `toolAcceptsDryRun(name)` (`registry.ts`, 229-232). |
| Executed | Yes | Dispatcher rejects `dry_run` on non-accepting tools (`dispatcher.ts`, 1119-1136). |
| Effective | Yes | `validateToolArgs` also refuses the flag unless advertised (per `lat.md/error-model.md#Validation boundaries`). |
| Observable | Yes | `VALIDATION_ERROR` at path `/dry_run`. |
| Settled/durable | N/A | Rejection only. |
| Repeatable | Yes | Domain set is static. |

## Trace

- **Tool/schema:** `DRY_RUN_DOMAINS` (`registry.ts`, 214-226): machinery, labor, markets, finance, leases, field_work, livestock, apiary, storage, operations, scheduler.
- **Registration/availability:** `withDryRunEntries` wraps those entries (`registry.ts`, 592).
- **Handler:** `withDryRun` (`tools/dry-run.ts`, 60-68).
- **Engine mutation:** none when rejected.
- **Observation/alert:** validation issue.
- **Source symbol:** `src/farmbench/tools/registry.ts#toolAcceptsDryRun`.
- **Evidence class:** source-verified.

## Result

Partial. Gating works, but the domain set is defined twice: `registry.ts` 214-226 and `input-schema-fallbacks.ts` 317-329 (identical today). `registry.ts` decides dispatch admission while `input-schema-fallbacks.ts` feeds schema generation (`schema-extras.ts`, 35); if they drift, a provider schema could advertise `dry_run` for a domain the dispatcher rejects (finding F10-2).
