# Step 6 — Validation

All commands read-only; outputs under `/tmp/opencode/evidence/`. Evidence: **[RT]**.

| Command | Result |
|---|---|
| `bun run api:barrels` | PASS — 1011 root / 671 engine / 163 ops exports (`api:barrels.txt`) |
| `bun run api:check` | FAIL — `public API manifest is out of date` (`api:check.txt`) |
| `bun test tests/unit/tool-schema-parity.test.ts` | PASS — 4 pass / 0 fail, 987 expects (`test-tool-schema-parity.txt`) |
| `bun run release-check` | PASS — `Release check passed.` (`release-check.txt`) |
| `bun run types` | PASS (`types.txt`) |
| `node_modules/.bin/lat check` | PASS — `All checks passed in 40.8s` (`lat-check.txt`) |
| `bun run lint` | PASS — exit 0 (`lint.txt`) |
| `bun run check` | Not completed: chain stops at `file-size` (four grown source files) |

No repository file was changed to force `api:check` green.
