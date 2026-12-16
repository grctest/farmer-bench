# Verification - precision-agronomy farmer

## Checked this session (source-verified)

- `src/farmbench/engine/variable-irrigation.ts:136-165` - `setVariableIrrigation` bounds (known zone, unique, 0.5-1.5) with no evidence requirement; `:64,92` factor clamps.
- `src/farmbench/engine/strip-trials.ts:49` `stripTrialYearReady`; `:181,284,296` callers; `:249-266` `stripTrialVarietyDecision` requiring `confidence === 'high'`.
- `src/farmbench/tools/registry/crop-animal-expansion.ts:253` `set_variable_irrigation` registration.

## Not done

- No `bun test`, no full check, no live provider, no dispatcher probe (not authorized).
- No precision-agronomy 365-day run.
- Sensor/subscription settlement absence is based on lat.md's explicit `settlementInput: false` statement rather than an exhaustive grep of the engine.

## Committed-artifact evidence

- `docs/reference/scripted-year-baseline.json` - mixed driver, unprofitable on all three seeds.

## Residual risk

- PA-02 could be judged intended: information is supposed to change decisions, not state. It is reported because the persona's premise is that information spending pays, and no evidence measures it.
