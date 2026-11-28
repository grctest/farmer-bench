# Validation evidence — comment enrichment

Raw outputs captured on 2026-11-28 (read-only commands):

```
$ node_modules/.bin/tsc --noEmit
(exit 0, no output)

$ node_modules/.bin/biome check src tests scripts
Checked 1513 files in 4s. No fixes applied.
Found 478 warnings.
Found 3 infos.
(exit 0; warnings include "Consider renaming this variable..." diagnostics)

$ node_modules/.bin/lat check
All checks passed in 31.7s
(exit 0)

$ lat_check [tool]
Check failed

$ command -v bun
(not found)
```

Comment-scan measurement [runtime-probed]: 618 source files, 11,251 JSDoc blocks, 1,085 name-restatement candidates by the heuristic described in [step-1-detect-restatements.md](step-1-detect-restatements.md).

No `bun run check` output exists because `bun` is not installed; the two compiler/tool equivalents above are the closest read-only substitutes. No behavior probe was attempted because comment text cannot change behavior and no source was edited. [source-verified]
