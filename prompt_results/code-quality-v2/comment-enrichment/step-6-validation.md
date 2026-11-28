# Step 6 — Validation evidence (comment audit)

| Check | Command | Result | Label |
|---|---|---|---|
| Types | `node_modules/.bin/tsc --noEmit` | exit 0 | runtime-probed |
| Lint/format | `node_modules/.bin/biome check src tests scripts` | exit 0 — 478 warnings, 3 infos, 0 fixes applied | runtime-probed |
| Graph | `node_modules/.bin/lat check` | All checks passed (exit 0) | runtime-probed |
| Graph wrapper | `lat_check` tool | "Check failed" (no detail); CLI authoritative | runtime-probed |
| Aggregate | `bun run check` | NOT RUN — `bun` not installed | blocker |

Because no source file was edited, these results describe the current baseline; they do not prove that a future rewrite keeps the gate green. The invariance argument is structural: only JSDoc text is proposed for change, so compiled output, exported names and values are unchanged. [source-verified]
