# Step 5 — Validation

All commands read-only; outputs under `/tmp/opencode/evidence/`. Evidence: **[RT]**.

| Command | Result |
|---|---|
| `bun test tests/unit/tool-schema-parity.test.ts` | PASS — 4 pass / 0 fail, 987 expects (`test-tool-schema-parity.txt`) |
| `bun test tests/unit/crossfixes-codes-schema.test.ts` | **FAIL — 3 pass / 1 fail**, `WINDOW_OVERLAP` (`test-crossfixes-codes-schema.txt`) |
| `bun run catalog` | PASS — catalog hash `408500d47430f6…` (`catalog.txt`) |
| `node_modules/.bin/lat check` | PASS — `All checks passed in 40.8s` (`lat-check.txt`) |
| `bun run types` | PASS (`types.txt`) |
| `bun run check` | Not completed: chain stops at `file-size` (four grown source files) |

No file was changed to force a gate green.
