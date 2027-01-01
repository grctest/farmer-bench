# Stage 11 — Evidence

## Fixed-seed / deterministic probes run

1. `bun /tmp/fbprobes/scenarios.ts`:
   - 33 unique scenarios, 0 bad drivers, 0 bad horizons.
   - `assertScenarioLibrary()` and `assertScenarioRulesImmutable()` passed.
   - 11 malformed scenario cases rejected (forbidden fields, unknown field, unknown driver, bad days, bad difficulty/observability/perturbation/inspectionProbability/stance/pairedWith); `observability: 'missing'` accepted.
   - duplicate/empty/unknown family definitions rejected.
   - `scenarioSeedSet('baseline-noop-3d')` produced 200 seeds (`scenario-noop:001` …).
   - personas 10/10 with signature checks; unknown persona returned `passed: true` with `evaluated: false`.
   - synthetic dominance check returned `baseline` as dominated.
2. `bun /tmp/fbprobes/run-scenario.ts`:
   - `runScenario('baseline-noop-3d')` completed on its fixed seed with `obs: full`, `perturbation: baseline`, `nav: 22133011`.

## What is observable

Scenario validation, family/pack referential integrity, seed expansion and persona signature evaluation are live and observable. The persona evaluator has a fail-open unknown-id branch, and the allowlist constants are not exposed for symbol-level verification.

## What could not be run

- No full 365-day persona or scenario stress run was attempted (not required for configuration validity; `runScenario` on the no-op baseline was exercised).
