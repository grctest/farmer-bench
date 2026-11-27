# Verification — file-size modularization

## Environment

`bun`: MISSING. `node`: v26.13.1. `typescript`: 6.0.3. `lat` CLI: `node_modules/.bin/lat`. `git status --short`: clean before and after. `scripts/file-size-baseline.json`: 330 paths.

## Runtime-probed

```
$ ./node_modules/.bin/lat check
All checks passed in 29.7s
(exit 0)

$ ./node_modules/.bin/tsc --noEmit
(exit 0, no output)

$ ./node_modules/.bin/biome check src tests scripts
(exit 0; 464 non-fatal warning lines)
```

## Static gate reimplementation (not a bun runtime probe)

Reimplemented `scripts/check-file-length.ts`: `git ls-files -z --cached --others --exclude-standard`, `lat.md/` + `AUDIT_OUTPUT_PREFIXES` skips, 1,500-line cap, baseline comparison. Result: 10,152 files checked, 332 oversized, 2 new oversized (both `prompt_results/agent-extra-readiness/information/subscription-timeliness-farmer/evidence/`), 2 grown past baseline (`src/farmbench/engine/observe-alerts.ts` 2375>2374, `src/farmbench/engine/observe-views.ts` 3467>3466). The canonical gate would exit 1.

Existing seam evidence verified by direct reads: 97 files in `src/farmbench/tools/registry/`, and the leaf modules `engine/lease-shared.ts`, `engine/livestock-constants.ts`, `tools/registry/info-common.ts`. Gate scripts `check-architecture.ts`, `check-import-cycles.ts`, `check-orphan-modules.ts`, `check-unused-exports.ts` all exist.

## Not run

`bun run file-size`, `bun run orphans`, `bun run unused-exports`, `bun run cycles`, `bun run arch`, `bun run api:barrels`, `bun run check`, `bun run golden`, `bun run reference:check`. No golden hash or reference-year value was measured. No repository file was modified, so there is no post-split tree to validate.
