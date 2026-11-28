# Step 5 — Validation

All commands read-only; outputs under `/tmp/opencode/evidence/`. Evidence: **[RT]** + **[ART]**.

| Command | Result |
|---|---|
| `node_modules/.bin/lat check` | PASS — `All checks passed in 40.8s` (`lat-check.txt`) |
| `bun test tests/unit/validity/scoring-validity.test.ts` | PASS — 13 pass / 0 fail, 79 expects (`test-scoring-validity.txt`) |
| `bun run reference:check` | **FAIL** — seed-2 profit `-26548381 != -26554568`; README and `lat.md/validity-evidence.md` figures drift [ART] (`reference:check.txt`) |
| `bun test tests/golden` | **FAIL** — `noop-run.json` catalogHash `e0adb84b…` [ART] vs current `408500d4…` [RT] (`golden.txt`) |
| `bun run check` | Not completed: chain stops at `file-size` |

No file was changed to force a gate green. Golden/reference drift is committed-artifact drift, not produced by this audit.
