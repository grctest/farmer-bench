# Ruleset contract

Checks that `standard` hashes stay identical with and without explicit realism flags and that absent spatial keys are legacy-identical.

## Documented intent
- `lat.md/architecture.md#Rulesets and comparability`, `lat.md/validity.md`: standard/ruleset separation, never mix on one leaderboard.

## Current source / runtime
- `parseRulesetId`, `STANDARD_SPATIAL`, `REALISM_SPATIAL` and `resolveLivestockDetail` distinguish rulesets; `standard` rejects non-herd livestock detail. `[source-verified]` (`engine/run-config.ts:62,76,98,260`).
- `[runtime-probed]` seed 1 default `stateHash` is `09ca647bb41fbcf6…`, matching the current standard-hash value recorded for the explicit-flag comparison in the prior pass (flag neutrality held then; source now enforces the constraint).

## Finding
None reproduced. The earlier H2 "standard hashes differ with explicit flags" claim is **not reproducible** in this tree. `[runtime-probed]`, `[source-verified]`.

## Verdict
**Pass.**
