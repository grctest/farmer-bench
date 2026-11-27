# Step 6 — Validation evidence

All validation below was read-only. No repository file was changed to make a check pass.

## Commands actually run

| Command | Result | Classification |
|---|---|---|
| `./node_modules/.bin/lat check` | `All checks passed in 29.7s` (exit 0) | **runtime-probed** |
| `./node_modules/.bin/tsc --noEmit` | exit 0, no output | **runtime-probed** |
| `./node_modules/.bin/biome check src tests scripts` | exit 0; 464 lines of non-fatal warnings (e.g. `noShadow` at `engine/automation-assets.ts:155`, `engine/beneficials.ts:138`) | **runtime-probed** |
| AST scan of 616 `src/**/*.ts` with TypeScript 6.0.3 | 7,730 exports, 1,106 with adjacent `@lat:`, 740 `@lat:` comments | **source-verified static scan** |
| Whole-file wiki-link scan of non-test `lat.md/*.md` | 185 `[[src/…]]` links without a `#symbol` | **source-verified static scan** |

## Blocked commands (not run)

`bun` is not installed in this shell (`command -v bun` → MISSING; `package.json` pins Bun 1.3.14). Therefore the prompt-mandated aggregate `bun run check` — and with it the `lat check` step as invoked by the project's own toolchain — could **not** be executed. No CLI probe (`farmbench --help`, `catalog check`, `smoke`, `run`) was performed. These are recorded as blockers, not as passes.

The dedicated `lat_check` tool returned `Check failed` without diagnostics; the repository-local CLI reported success. Because this audit changed no `lat.md/` content, there is no new graph state to validate beyond the baseline above.

## Interpretation

The link-resolution contract is satisfied today: every wiki link and `@lat:` reference validates. The findings in this audit concern **specificity and anchor coverage**, which `lat check` does not measure — a whole-file link and a missing anchor both pass the validator. Consequently a green `lat check` is necessary but not sufficient evidence for this prompt's goal; the proposed edits in [findings-and-fixes.md](findings-and-fixes.md) are what would close the gap.
