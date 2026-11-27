# Step 6 — Validation evidence

## Run (read-only)

| Command | Result |
|---|---|
| `./node_modules/.bin/lat check` | `All checks passed in 29.7s` (exit 0) |
| `./node_modules/.bin/tsc --noEmit` | exit 0, no output |
| `./node_modules/.bin/biome check src tests scripts` | exit 0 with 464 non-fatal warnings |
| AST name scan (616 files, TS 6.0.3) | 1,271 vague-name hits; high-signal subset documented in step 1 |
| `api-manifest.json` read | `schemaVersion: 1`, keys `exports` / `fingerprint` |

## Not run (blockers)

`bun run types`, `bun run lint`, `bun run check`, `bun run golden`, `bun run reference:check` — `bun` is not installed (`command -v bun` → MISSING). `tsc --noEmit` and `biome check` were run as direct equivalents for the type and lint gates only. Golden hashes and the reference-year artifact were **not** recomputed; no claim of unchanged hashes is made from a runtime probe. The no-change expectation is a source-level argument: proposals rename only internal parameters/locals.

## Interpretation

All validators pass on the untouched tree. Because no rename was applied, the post-refactor validation requested by the prompt cannot be performed here; `verification.md` records the reproducible commands for that later pass.
