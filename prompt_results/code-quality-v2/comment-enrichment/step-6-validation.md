# Step 6 — Validation evidence

## Commands actually run (read-only)

| Command | Result |
|---|---|
| `./node_modules/.bin/lat check` | `All checks passed in 29.7s` (exit 0) |
| `./node_modules/.bin/tsc --noEmit` | exit 0, no output |
| `./node_modules/.bin/biome check src tests scripts` | exit 0; 464 lines of warnings (non-fatal under `biome.json`) |
| AST comment scan (616 files, TS 6.0.3) | 440 restatement candidates; 740 `@lat:` comments |

## Blocked

`bun` is not on PATH (`command -v bun` → MISSING). The prompt requests `bun run lint`, `bun run types` and `bun run check`; none could be executed. Direct equivalents that do not need `bun` were run instead: `tsc --noEmit` for the type gate and `biome check` (without `--write`) for lint. `bun test`, `bun run reference:check` and CLI probes were not run; no runtime probe is claimed for them.

## What the green checks do and do not prove

A green `lat check`, `tsc` and Biome confirm the **current tree** has valid backlinks, no type errors and no fatal lint errors. They do not evaluate comment quality — the 440 restatements pass all three gates. This is why the findings in [findings-and-fixes.md](findings-and-fixes.md) are text-level and why a re-run after implementation is required rather than assumed.

Because no comment was actually edited, the post-refactor validation requested by the prompt cannot be performed in this analysis-only pass; the command list above is the reproducible baseline for that future pass.
