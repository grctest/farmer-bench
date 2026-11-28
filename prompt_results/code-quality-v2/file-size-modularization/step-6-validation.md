# Step 6 — Validation evidence

| Check | Command | Result | Label |
|---|---|---|---|
| File-size gate | Faithful reimplementation of `scripts/check-file-length.ts` | 10,924 files; 330 oversized; **12 violations** (files past baseline); 0 new oversized audit paths | runtime-probed (reimplementation) |
| Graph gates | `bun run orphans/unused-exports/cycles/arch` | NOT RUN — no `bun`; cycle gate independently red per docs | blocker / committed-artifact |
| Aggregate | `bun run check`, `reference:check`, golden | NOT RUN — no `bun` | blocker |
| Graph | `node_modules/.bin/lat check` | All checks passed, exit 0 | runtime-probed |
| Types | `node_modules/.bin/tsc --noEmit` | exit 0 | runtime-probed |
| Lint | `node_modules/.bin/biome check src tests scripts` | exit 0; 478 warnings, 3 infos | runtime-probed |

No behavior-change measurement is claimed: no file was split and the canonical gates could not run. [source-verified]
