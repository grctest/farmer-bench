# Stage 8 - Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that the hub gates every mutation, or is the hub cosmetic?

## Source-level evidence (runtime not re-probed)

- The hub is not cosmetic: every scored mutation path in `src/` calls it (README call graph), and the dispatcher discards a rejected candidate state before commit (`dispatcher.ts:1540-1554`). A hub that was merely advisory could not abort a tool result or fail a tick.
- The deterministic runner drives `endPhase` through `src/farmbench/runner/phase-advance.ts:116`, so a 365-day year passes through the Night-close hub once per day, plus the hub on every tool call.
- The opening state itself is hub-validated (`scenario.ts:826`, `facade.ts:218`), so a season starts from a state the hub accepts.
- Regression evidence exists in the test tree (not run here): property tests assert `assertStateInvariants` on effect fuzz outputs (`tests/property/engine/effects-fuzz.test.ts:161`), opening scenarios (`tests/property/engine/opening-scenarios.test.ts:38`) and many domain tests (e.g. `tests/apiary-economics.test.ts:261`). The `prompt_results/testing-readiness/invariant-violation-probe/` audit in the repo independently exercised the hub statically.

## What is missing for a fully evidenced claim

- No fixed-seed run artifact is cited here because the overnight rules forbid dispatcher probes and the full test suite; runtime behavior is **not re-probed**. The claim "the hub gates every mutation" is therefore source-verified, not season-verified.
- A deliberately corrupt state submitted through a tool would be the decisive probe. The expected envelope is `rejected` + `VALIDATION_ERROR` + `reason: INVARIANT_VIOLATION` (`dispatcher.ts:1542-1551`); this is the regression test to add in CI.

## Verdict

Source-verified as real and load-bearing; a season-level probe remains future work (environment restriction, not a source finding).
