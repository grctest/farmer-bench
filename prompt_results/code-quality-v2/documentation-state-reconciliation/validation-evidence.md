# Validation evidence — documentation-state reconciliation

Captured 2026-11-28, read-only:

```
$ node_modules/.bin/lat check
All checks passed in 31.7s   (exit 0)

$ lat_check [tool]
Check failed

$ node_modules/.bin/tsc --noEmit
(exit 0)

$ node_modules/.bin/biome check src tests scripts
Checked 1513 files in 4s. No fixes applied.
Found 478 warnings. Found 3 infos.   (exit 0)

$ command -v bun
(not found)
```

Faithful gate reimplementations (Node + TypeScript 6.0.3, same constants and traversal as `scripts/check-function-length.ts` and `scripts/check-file-length.ts`): [runtime-probed]

```
FUNCTION: FILES=618 OVER_800=12   (1193, 1072, 1022, 950, 885, 878, 877, 859, 848, 846, 828, 807)
FILE:     Checked 10924 files; oversized now 330; baseline entries 330; VIOLATIONS=12
          observe-views.ts 3521>3467; observe-alerts.ts 2383>2377; registry/machinery.ts 3164>3119; ...
```

`lat.md/code-quality-improvements.md:33` corroborates both gate failures as committed documentation [committed-artifact]. No `bun run check` output exists (no `bun`); no CLI probe output exists for the same reason.
