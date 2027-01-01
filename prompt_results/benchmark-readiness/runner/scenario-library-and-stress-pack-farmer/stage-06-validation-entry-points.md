# Stage 06 — Validation entry points

## Promise

`assertScenarioLibrary` is the real guard; `assertScenarioRulesImmutable` only delegates to it (no extra checks, no module-load hook). `assertScenarioFamilies` is the only module-load guard.

## Observed

- `src/farmbench/runner/scenario-library.ts#assertScenarioRulesImmutable` contains exactly `assertScenarioLibrary(scenarios);`.
- `assertScenarioLibrary()` passed on the shipped library and rejected all malformed test records in stages 02–05.
- The only top-level call is `assertScenarioFamilies();` (line ~549). Neither `assertScenarioLibrary` nor `assertScenarioRulesImmutable` runs at module load, matching the docs.
- No production caller invokes `assertScenarioLibrary`/`assertScenarioRulesImmutable`; callers found are `tests/unit/engine/conduct-probes.test.ts`, `tests/unit/runner/drivers-scenarios-competitors.test.ts`, and the `public/ops-runner.ts` re-export.
- `assertScenarioRulesImmutable` has no internal production caller, as documented.

## Verdict

**Works as documented; operational risk.** The guard is real when called, but a runtime process can load a malformed scenario table without invoking it (only tests and ops call it). Since `SCENARIOS` is a shipped constant, the current risk is low but the seam is advisory at runtime.

## Fix

Consider calling `assertScenarioLibrary()` once in development/test bootstrap or in `runScenario` before executing; do not add it to module load if that would break the documented contract.
