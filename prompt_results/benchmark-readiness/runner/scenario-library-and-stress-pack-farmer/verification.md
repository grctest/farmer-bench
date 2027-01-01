# Verification — scenario-library-and-stress-pack-farmer

Commands were run from `/workspace/farmer-bench` on 2026-12-31. Only targeted tests and lightweight checks were run; no golden/reference regeneration or full test suite.

## Targeted tests

| Command | Result |
| --- | --- |
| `bun test tests/unit/runner/scenario-families.test.ts` | exit 0; 4 pass / 0 fail. Covers family resolution, exported allowlists, forbidden-field ordering, and `runScenario` library validation. |
| `bun test tests/unit/engine/conduct-probes.test.ts -t "evaluatePersonaSignature"` | exit 0; 1 pass / 0 fail. Covers fail-closed unknown persona ids. |
| `bun test tests/unit/cli.test.ts -t "scenario library"` | exit 0; 1 pass / 0 fail. Covers `scenario list|run|family` CLI routing. |
| `bun test tests/unit/runner/drivers-scenarios-competitors.test.ts -t "scenario library"` | exit 0; 1 pass / 0 fail. Existing scenario immutability/paired-pack contract still passes. |

## Lint / format / API contract

| Command | Result |
| --- | --- |
| `bunx biome check src/farmbench/runner/personas.ts src/farmbench/runner/scenario-library.ts src/farmbench/public/ops-runner.ts src/farmbench/cli/commands/scenario.ts src/farmbench/cli.ts tests/unit/runner/scenario-families.test.ts tests/unit/engine/conduct-probes.test.ts tests/unit/cli.test.ts` | exit 0; 1 pre-existing warning (`personas.ts` `probe` shadowing at lines 799/811, unrelated to this change). |
| `bun run api:manifest` | exit 0; wrote `src/farmbench/api-manifest.json` with 1126 exports. |
| `bun run api:check` | exit 0; `public API manifest matches 1126 exports`. |
| `bun run api:barrels` | exit 0; `API barrel consistency passed (1126 root, 717 engine, 209 ops exports)`. |
| `lat check` | exit 1; 295 pre-existing lat validation errors unrelated to this report (missing unit-test sections, overlong leading paragraphs). No error mentions `cli/commands/scenario.ts` or the edited `cli-commands.md`/`runner-scripts.md` sections. |

## Manual probes

| Command | Result |
| --- | --- |
| `bun src/farmbench/cli.ts scenario list` | exit 0; JSON `kind: "scenario_list"` with scenario ids, family ids and pack ids (contains `baseline-noop-3d`, `S-W1`, `survivalist-difficulty`). |
| `bun src/farmbench/cli.ts scenario run baseline-noop-3d --seed probe-seed` | exit 0; JSON `kind: "scenario_run"`, `observability: "full"`, `perturbation: "baseline"`, `outcome: "completed"`, `navCents: 22131880`, `finalHash: 8ec33b1c566289c27b5082c87ca03b5b8f8576b04062f709cac8d6b49a64dae9`. |
| `bun -e` probe calling `evaluatePersonaSignature('nope', baselineResult)` | exit 0; printed `RangeError unknown persona: nope` (fail-closed). |
| `bun -e` probe printing `SCENARIO_FIELDS.size` / `FORBIDDEN_RULE_FIELDS.size` | exit 0; `SCENARIO_FIELDS size 13 FORBIDDEN size 7`. |
| `bun -e` probe printing `familyFidelityReport()` | exit 0; `{"families":26,"distinctConfigs":13,"duplicates":17}` (existing alias disclosure still works). |

## Not run (intentionally)

- Full `bun test` suite and `bun run types` (full-repo checks) were not run per the minimal-verification directive.
- No `golden`, `golden:update`, `reference:year`, coverage or broad generators were run.
