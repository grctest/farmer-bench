# Step 5 — Validation

All commands read-only; outputs under `/tmp/opencode/evidence/`. Evidence: **[RT]** + **[ART]**.

| Command | Result |
|---|---|
| `bun run api:check` | **FAIL** — manifest out of date (`api:check.txt`) |
| `bun run api:barrels` | PASS — 1011 root / 671 engine / 163 ops (`api:barrels.txt`) |
| `bun run release-check` | PASS (`release-check.txt`) |
| `bun run catalog` | PASS — hash `408500d4…` (`catalog.txt`) |
| `bun run reference:check` | **FAIL** — seed-2 profit drift (`reference:check.txt`) |
| `bun test tests/golden` | **FAIL** — committed catalogHash `e0adb84b…` [ART] vs `408500d4…` [RT] (`golden.txt`) |
| `bun test tests/unit/validity/scoring-validity.test.ts` | PASS — 13 pass / 0 fail |
| `node_modules/.bin/lat check` | PASS — `All checks passed in 40.8s` (`lat-check.txt`) |

No repository file was changed to force a gate green. Manifest/golden/reference drift is current and must be resolved in an authorized regeneration change.
