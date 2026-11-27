# Step 5 — Keep gates green

Authoritative graph scripts exist in the repo: `scripts/check-architecture.ts`, `scripts/check-import-cycles.ts`, `scripts/check-orphan-modules.ts`, `scripts/check-unused-exports.ts`, `scripts/check-file-length.ts`, `scripts/check-api-barrels.ts` (confirmed by direct file reads). Their relevant contracts:

| Gate | What a split must prove |
|---|---|
| `bun run orphans` (`check-orphan-modules.ts`) | New modules are imported by at least one wired consumer; a helper file nobody imports fails. |
| `bun run unused-exports` (`check-unused-exports.ts`) | Re-exports that no caller uses still count against the ratchet in `scripts/unused-exports-baseline.json`; add re-exports only where a real caller exists. |
| `bun run cycles` (`check-import-cycles.ts`) | Runtime import graph stays acyclic; type-only edges are excluded. |
| `bun run arch` (`check-architecture.ts`) | Engine files still avoid `tools`, `providers`, `runner`, `observe`, `persistence`, `season`, `validity`, `cli` (`ENGINE_FORBIDDEN_SEGMENTS`, :46-54); full nine-layer table is computed by `forbiddenSegmentsFor` (:84) but only the engine hop is enforced today. |
| `bun run api:barrels` (`check-api-barrels.ts`) | `public-engine.ts` / `public/engine.ts` runtime export sets match; `ops-surface.ts` exports exist in `index.ts`. |
| `bun run file-size` | No new oversized file and no baselined file growth. |

## Source-verified gate caveats

- `check-architecture.ts:18-19` TODO documents known upward edges still owned elsewhere (settings→runner, tools→runner/season, providers/season→cli, persistence→runner/engine); a split must not add a new one.
- `check-architecture.ts:117-123` rejects backup artifacts (`*.new`, `*.bak`, `*.orig`, `*.save`, `*.tmp`, `~`), with one known stale copy allow-listed (`src/farmbench/engine/agronomy.ts.new`). Several other probe/temp artifacts exist in `src/farmbench/engine/` but do not match that suffix pattern; do not introduce new ones during a split.
- None of these gates could be executed here (`bun` missing). `tsc --noEmit` and `lat check` passed on the untouched tree; `lat check` does not enforce import direction or size.

## Recommended gate order after implementation

`bun run file-size` → `bun run orphans` → `bun run unused-exports` → `bun run cycles` → `bun run arch` → `bun run api:barrels` → `bun run check` → `bun run golden` → `bun run reference:check` → `lat check`.
