# Validation evidence — self-descriptive naming

Captured 2026-11-28:

```
$ node_modules/.bin/tsc --noEmit
(exit 0)

$ node_modules/.bin/biome check src tests scripts
Checked 1513 files in 4s. No fixes applied.
Found 478 warnings. Found 3 infos.   (exit 0)
  (warnings include "Consider renaming this variable. It's easy to confuse
   the origin of variables if they share the same name.")

$ node_modules/.bin/lat check
All checks passed in 31.7s   (exit 0)

$ lat_check [tool]
Check failed

$ command -v bun
(not found)
```

`bun run types`, `bun run lint`, `bun run check`, golden tests and `bun run reference:check` were not run (no `bun`). Golden/reference artifacts were not recomputed; no behavior change was applied, so invariance is structural only. [source-verified]
