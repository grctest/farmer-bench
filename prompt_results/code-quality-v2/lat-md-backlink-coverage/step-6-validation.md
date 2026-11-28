# Step 6 — Validation evidence

| Check | Command / method | Result | Label |
|---|---|---|---|
| Knowledge graph | `node_modules/.bin/lat check` | All checks passed (exit 0, 31.7 s) | runtime-probed |
| Knowledge graph (tool wrapper) | `lat_check` tool | Reported "Check failed" with no detail; CLI is authoritative and passed | runtime-probed (tooling discrepancy) |
| Types | `node_modules/.bin/tsc --noEmit` | exit 0 | runtime-probed |
| Format/lint | `node_modules/.bin/biome check src tests scripts` | exit 0 (478 warnings, 3 infos, no fixes applied) | runtime-probed |
| Aggregate gate | `bun run check` | NOT RUN — `bun` not installed (`command -v bun` → not found) | blocker |

## Interpretation

`lat check` resolves every existing wiki link and source-symbol link; it does **not** evaluate link specificity or detect a missing `// @lat:` on a non-spec symbol. Therefore the remaining L-01/L-03 gaps are not validator failures. [runtime-probed / source-verified]

`bun` absence also blocks the `farmbench --help` and CLI probes used in other audits; no such probe is claimed here. The fixed seed `--seed 1` was adopted throughout; no live model provider was invoked. [committed-artifact — `package.json` scripts]
