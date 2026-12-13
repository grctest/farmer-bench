# Stage 1 — Orientation

Question: under `--seed 1`, does the agent see zone means, cache version and field quality before it acts?

## What the source shows

- `get_grid_status` publishes, per field: zone moisture means (`zoneMoistureMm`), `cache: { scope, version, bumps }`, and `lod` with `fieldQDay`, `qDayByZone` and the tick checksum (`src/farmbench/tools/registry/grid.ts:67-120`).
- The dispatcher status payload also carries `spatial: { checksum, scopes }` and `rollupCache` stats for the session (`src/farmbench/runner/dispatcher.ts:1466-1467`, `src/farmbench/runner/session-commit.ts:46-58`).
- The `lod.fieldQDay`/`qDayByZone` come from the module-global `lastStats`, not the session world (`grid-tick.ts:287-291`, `1358`; see `07-live-callers.md`), so the displayed quality can belong to another session.
- `get_field_status` does not publish cache version/bumps at all (grep of `src/farmbench/tools/registry/observability.ts` finds no rollup-cache read).

## Verdict

**Partial.** Zone means, cache version and field quality are all visible through `get_grid_status`, but the quality figures are not reliably the session's, and `get_field_status` lacks the cache view the prompt asks for.
