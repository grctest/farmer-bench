# Findings and fixes

## Medium

### F1. `evaluatePersonaSignature` fails open on an unknown persona id

- **Evidence:** `bun /tmp/fbprobes/scenarios.ts` → `evaluatePersonaSignature('nope', ...)` returned `{"evaluated":false,"checks":[],"passed":true}`.
- **Live caller chain:** `src/farmbench/runner/personas.ts#runPersona` throws for unknown ids, but `#evaluatePersonaSignature` and `PERSONA_FALSIFICATION_REPORT` consume its result; any caller checking only `.passed` would accept a fabricated persona.
- **Fix:** throw `RangeError` when `PERSONAS.find(...)` is undefined (or return `passed: false` alongside `evaluated: false`). Keep `PERSONA_FALSIFICATION_REPORT` fail-closed as it already counts `unevaluatedClaims`.

### F2. Scenario allowlist constants are not exported for symbol-level verification

- **Evidence:** `src/farmbench/runner/scenario-library.ts` declares `const SCENARIO_FIELDS` and `const FORBIDDEN_RULE_FIELDS` without `export`; dynamic import key scan returned `[]`.
- **Impact:** the prompt/doc symbol references (`#SCENARIO_FIELDS`, `#FORBIDDEN_RULE_FIELDS`) cannot be imported or audited by an operator; `lat check` may not bind a private symbol.
- **Fix:** export both constants through the ops surface (or update docs to point at `assertScenarioLibrary`); no validation logic change.

### F3. Runtime scenario validation is test/ops-only

- **Evidence:** `assertScenarioLibrary` and `assertScenarioRulesImmutable` have no production callers; only `assertScenarioFamilies()` runs at module load. `runScenario` does not call `assertScenarioLibrary`.
- **Impact:** a malformed programmatic scenario array would execute unchecked in production.
- **Fix:** call `assertScenarioLibrary` at the start of `runScenario` (cheap, bounded) and optionally validate `scenarios` in any loader entry point.

## Low

### F4. Most Plan 21 families are aliases of the same configuration

- **Evidence:** `familyFidelityReport()` returns `families: 26, distinctConfigs: 13`; 17 families share canonical configs (e.g. `S-W1`/`S-W5` → `survivalist-stress-delayed`).
- **Impact:** family labels overstate the number of distinct stress experiments; this is disclosed by `familyFidelityReport` but may confuse reporting.
- **Fix:** document the aliasing or give each family a unique seed/difficulty/observability tuple.

### F5. `runScenario` / `scenarioFamily` / `listScenarios` have no production callers

- **Evidence:** `rg` found only tests, `public/ops-runner.ts`, and `api-manifest.json`.
- **Impact:** scenario execution is an API harness rather than a live operator/CLI path in this repo slice.
- **Fix:** wire scenario execution into a CLI/ops command or mark the helpers explicitly API-only.

## Implementation status

All five findings are resolved in the current tree. Verification commands and exit codes are recorded in [verification.md](verification.md).

| Finding | Severity | Status | Files and symbols changed | Evidence |
| --- | --- | --- | --- | --- |
| F1 | Medium | Implemented and verified | `src/farmbench/runner/personas.ts#evaluatePersonaSignature` now throws `RangeError('unknown persona: <id>')` for unknown ids; a known persona with no signature checks returns `evaluated: false, passed: false` (fail-closed). | `tests/unit/engine/conduct-probes.test.ts` → `evaluatePersonaSignature fails closed for an unknown persona id`; inline probe printed `RangeError unknown persona: nope`. |
| F2 | Medium | Implemented and verified | `src/farmbench/runner/scenario-library.ts#SCENARIO_FIELDS` and `#FORBIDDEN_RULE_FIELDS` are exported; re-exported through `src/farmbench/public/ops-runner.ts` (and the ops/root surfaces); `src/farmbench/api-manifest.json` regenerated (1126 exports). | `tests/unit/runner/scenario-families.test.ts` → `scenario allowlists are exported and forbid rule fields first`; `bun run api:check` (`public API manifest matches 1126 exports`) and `bun run api:barrels` passed. |
| F3 | Medium | Implemented and verified | `src/farmbench/runner/scenario-library.ts#runScenario` calls `assertScenarioLibrary()` before `loadScenario`, so a malformed programmatic scenario table cannot execute unchecked. | `tests/unit/runner/scenario-families.test.ts` → `runScenario validates the library before executing`; existing `drivers-scenarios-competitors.test.ts` scenario contract test passed. |
| F4 | Low | Already fixed and verified | No code change. The alias disclosure already exists: `src/farmbench/runner/scenario-library.ts#familyFidelityReport` is wired into `src/farmbench/runner/lifecycle-drivers.ts#driverRealismReport` (`labelFidelity`) and documented in `lat.md/runner-scripts.md` (Quality and disclosure helpers). | Inline probe: `familyFidelityReport()` → `{"families":26,"distinctConfigs":13,"duplicates":17}`. Changing family configs would alter comparability, so the disclosed-alias resolution stands. |
| F5 | Low | Implemented and verified | New `src/farmbench/cli/commands/scenario.ts#runScenarioCommand`; routed from `src/farmbench/cli.ts#runCli` (`scenario list|run <id>|family <id>|seeds <id>`) and listed in CLI help. Docs updated in `lat.md/cli-commands.md`, `lat.md/cli-and-operations.md`, `lat.md/runner-scripts.md`, and `src/farmbench/cli/README.md`. | `tests/unit/cli.test.ts` → `lists, inspects and runs the scenario library from the CLI`; manual runs of `bun src/farmbench/cli.ts scenario list` and `scenario run baseline-noop-3d --seed probe-seed` returned JSON (`outcome: "completed"`, `observability: "full"`). |

### Intentional behavior changes and comparability impact

- F1: unknown persona ids now raise `RangeError` rather than returning `passed: true`; callers that previously relied on the fail-open result must handle the error. Known-persona evaluation results and the fail-closed `PERSONA_FALSIFICATION_REPORT` are unchanged.
- F2: two public export names added; the API manifest fingerprint was regenerated via `bun run api:manifest`. No validation semantics changed.
- F3: `runScenario` now validates the shipped scenario library on entry (bounded over 33 records). Deterministic scenario outputs are unchanged.
- F5: new CLI surface only; no benchmark numerics or reference artifacts were regenerated.
