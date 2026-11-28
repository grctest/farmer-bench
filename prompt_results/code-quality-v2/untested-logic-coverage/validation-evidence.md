# Validation evidence — untested logic coverage

Captured 2026-11-28:

```
$ node_modules/.bin/lat check
All checks passed in 31.7s   (exit 0)
$ lat_check [tool] -> Check failed

$ node_modules/.bin/tsc --noEmit   (exit 0)
$ node_modules/.bin/biome check src tests scripts
Checked 1513 files in 4s. No fixes applied. Found 478 warnings. Found 3 infos. (exit 0)

$ command -v bun   (not found)
```

Symbol-reference scan over `tests/**` [runtime-probed]:

```
persistScoredRun         0 files
applyHarvestCompletion   0 files
invokeToolCore           0 files
orchestrateSeason        6 files
errorMessage             2 files
canonicalToolCode        1 file
assertSameSystemSet      1 file
```

New test file [committed-artifact / source-verified]: `tests/unit/engine/crop-completion.test.ts` — 4 tests at lines 78, 96, 119, 141; `grep -c '@lat:'` → 0; no `lat.md/tests/unit-engine.md` spec leaf found by grep.

`bun test`, `bun run test:coverage`, `bun run types` could not run (no `bun`); no coverage percentage or pass/fail result is claimed. [source-verified]
