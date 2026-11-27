# Step 1 — Search

Source-verified grep across `src/`, `scripts/`, `tests/`, root docs and `lat.md/` (excluding `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`). Patterns: `prompts/`, `testing_prompts/`, `environmental-prompts/`, `sales-prompts/`, `agent-readiness/`, `agent-sales-readiness/`, `testing-readiness/`, `prompt_results`, and bare `scenario`.

## Concrete audit-folder references found (production paths)

| Location | Kind |
|---|---|
| `src/farmbench/runner/lifecycle-drivers-environmental.ts:1462` | Comment: "ids must match the numeric prefixes in `sales-prompts/59-65`" |
| `scripts/check-file-length.ts:22-31` | `AUDIT_OUTPUT_PREFIXES` constant hard-codes 7 audit output folders; applied at line 50 |
| `lat.md/agent-readiness.md:41,57,59,63,65,69,71,121` | Concrete prompt and audit-output folder paths |
| `lat.md/testing-readiness.md:5,9` | `testing_prompts/`, `prompt_results/testing-readiness/<test>/` |
| `lat.md/flowers.md:55` | `sales-prompts/59-65` |

`README.md` and `CONTRIBUTING.md` contain **no** audit-folder references (source-verified). `src/farmbench/api-manifest.json` contains only `scenarioFamily` / `scenarioSeedSet` export names, which are domain concepts (scenario library), not audit paths. `docs/` contains no prompt/readiness paths.

## `scenario` matches are mostly legitimate domain vocabulary

Examples: `src/farmbench/core/rng.ts#RNG_STREAMS` includes `'scenario'`; `src/farmbench/engine/scenario.ts`; `src/farmbench/engine/state/opening-scenarios.ts`; `src/farmbench/catalog/schemas.ts` difficulty/observability labels referencing "scenario-library run modes". These describe the simulation's opening-scenario and difficulty features and are **not** audit-folder coupling. They were left out of the removal scope.

## Notable negative result

`src/farmbench/api-manifest.json` and generated tool docs do not embed audit paths. The coupling is confined to one runtime comment, one script constant, and prose in `lat.md/`.
