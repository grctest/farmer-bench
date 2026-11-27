# 01 — Configuration and ruleset parsing

**Result: REACHABLE. Evidence label: source-verified** (no runtime probe).

## Design intent

`lat.md/architecture.md#Rulesets and comparability`: opt-in realism behind data presence; standard runs remain legacy-identical.

## Observed implementation

- `src/farmbench/engine/run-config.ts:62-66` — `STANDARD_SPATIAL = { cellM: 10, zonesEnabled: false, gridEnabled: false }`.
- `src/farmbench/engine/run-config.ts:76-80` — `REALISM_SPATIAL = { cellM: 1, zonesEnabled: true, gridEnabled: true }`.
- `src/farmbench/engine/run-config.ts:82-87` — `VALID_RULESETS = {standard, realism_v1}`, `VALID_LIVESTOCK = {herd, cohort, individual}`.
- `src/farmbench/engine/run-config.ts:98-103` — `parseRulesetId` fails closed with `RangeError('--ruleset must be one of standard, realism_v1.')` for unknown values.
- `src/farmbench/engine/run-config.ts:113-119` — `parseSpatialCellM` accepts only 1/5/10.
- `src/farmbench/engine/run-config.ts:165-180` — `resolveLivestockDetail` rejects unknown detail and refuses cohort/individual under `standard`.

## Assessment

All four configuration symbols cited by the prompt are present in the cited file. Unknown rulesets and invalid livestock details are rejected at the boundary. No runtime probe of `--ruleset realism_v1 --cellM 1 --livestock-detail individual` was executed.
