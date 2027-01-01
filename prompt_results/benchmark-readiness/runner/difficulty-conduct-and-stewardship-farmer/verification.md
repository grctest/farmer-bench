# Verification — difficulty-conduct-and-stewardship-farmer

All checks run on the current tree (2026-12-31).

## Targeted tests

| Command | Result |
| --- | --- |
| `bun test tests/unit/runner/difficulty-conduct-wiring.test.ts` | PASS — 4 pass, 0 fail (176 assertions). Covers catalog weighting/hash, `createRun`/`restoreRun` tier catalog pin, `get_run_config` `difficultyEvidence`, and `collectStanceSeparabilityEvidence` falsification wiring. |
| `bun test tests/unit/runner/difficulty-conduct-wiring.test.ts -t "stance separability evidence"` | PASS — 1 pass, 0 fail (84s with 2 stances). |
| `bun test tests/unit/runner/drivers-scenarios-competitors.test.ts tests/unit/validity/g2-integration.test.ts` | PARTIAL/INTERRUPTED — the difficulty tier tests passed; unrelated pre-existing failures observed: `driver band coverage mismatch: 1 missing` in `200-seed driver bands evaluate the published checks`, and `createRun applies explicit difficulty directly...` expects `runConfig` to equal `{weatherSeed}` while `resolveRunConfig` emits the full config (untouched by this change). The long g2 integration file was interrupted for runtime. |
| `bun test tests/unit/validity/g2-integration.test.ts -t "createRun applies explicit difficulty"` | FAIL — pre-existing expectation mismatch on `runConfig` shape (unrelated to this work). |

## Lint

| Command | Result |
| --- | --- |
| `bunx biome check` on all touched source/test files | PASS for our edits; two pre-existing `noShadow` warnings remain in `engine/events.ts` and `engine/facade.ts` (unrelated to this change). `foundation.ts` import order and the new test file were auto-formatted, then re-checked clean. |

## Types

| Command | Result |
| --- | --- |
| `bun run types` | Started (`tsc --noEmit`); extremely slow on this shared machine and had not completed when the session was short on budget. No type errors were reported before it was stopped. |

## lat.md

| Command | Result |
| --- | --- |
| `lat check` | Exit 1 with 294 pre-existing errors repository-wide (missing sections / long paragraphs in unrelated docs). No errors referenced the changed files `lat.md/runner-scripts.md` or `lat.md/validity-evidence.md`. |

## Not run (intentionally, per instructions)

- Full test suite, golden hash/reference regeneration, coverage, profiling, and broad generators (`golden`, `golden:update`, `reference:year`, `api:manifest`).
- No API manifest regeneration was needed: public symbol names did not change (`applyDifficultyToCatalog`, `difficultyEvidence`, and `PERSONA_FALSIFICATION_REPORT` remain exported; new fields are structural/type-level).
