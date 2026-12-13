# Surface 3: registry memoization

Objective 3 - catalog and tool-schema memoization is immutable or keyed, never
mutated per session.

## Intended behaviour

`lat.md/runner-internals.md`: run-scoped session state, no shared mutable caches.
`lat.md/design-decisions.md`: identity as a cache key, never an authority.
`lat.md/catalog-loaders.md`: one validated catalog bundle.

## Source evidence

| Cache | Location | Verdict |
| --- | --- | --- |
| Catalog bundle | `src/farmbench/catalog/loader.ts:145`, `202-219` | Keyed by a content+mtime fingerprint and deep-frozen (`freezeCatalogBundle`, 182-198; frozen at 324). Never mutated per session. |
| Compiled catalog schemas | `src/farmbench/catalog/validate.ts:20` | `Map<schemaObject, ValidateFunction>`; schemas are immutable module constants. |
| Tool-arg validators | `src/farmbench/runner/tool-validation.ts:51` | Keyed by schema object; validators are stateless. |
| Handler arg surfaces | `src/farmbench/tools/input-schema-fallbacks.ts:688`, `701-718` | Keyed by `strict:name`; derived from static tables. |
| Installed tool names | `src/farmbench/engine/enabling-tool-integrity.ts:93-131` | Installed once from the registry; idempotent process constant. |
| System-set cache | `src/farmbench/engine/facade.ts:42`, `319-329` | Keyed by cache version + catalog hash + assembly-options digest; array frozen at 328. |
| Prepared statements | `src/farmbench/persistence/statement-cache.ts` | `WeakMap` keyed by the `Database` connection. |
| Session caches | `src/farmbench/runner/dispatcher.ts:547`, `660-690`, `1635-1665` | Per-session fields or `WeakMap<ToolSession, ...>`. |

## The exception

`src/farmbench/engine/machinery-system.ts:129-141` keeps
`activeEquipmentView` as a module-global `MachineryEquipmentView` written by
`createMachinerySystem` at construction (264) and read by fuel accounting
(`:906-917`). It is a catalog-derived view stored in one mutable global instead
of being keyed or threaded through the tick context. Two sessions built from
different catalogs in the same process therefore share whichever view was
installed last. Reported as **MED-1** in
[findings-and-fixes.md](findings-and-fixes.md).

Everything else in the table is immutable or keyed, so no per-session mutation
can leak.

Runtime not re-probed.
