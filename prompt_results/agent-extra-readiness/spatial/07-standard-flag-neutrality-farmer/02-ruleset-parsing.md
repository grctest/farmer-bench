# Stage 2 — Ruleset parsing

`src/farmbench/engine/run-config.ts#parseRulesetId:98-103` accepts only `standard` and `realism_v1` and fails closed with `RangeError('--ruleset must be one of standard, realism_v1.')`. `[SOURCE]`

## `--seed 1` probe [RUNTIME]

`parseRulesetId('bogus')` threw exactly that message. `resolveRunConfig` also rejects unknown rulesets at `:256-258`, and unknown difficulty/observability labels at `:265-278`.

## Caller chain

`src/farmbench/cli/commands/run.ts#runCommand:268` → `parseRulesetId` → `createRun` (`facade.ts:96`) → `resolveRunConfig`. `[SOURCE]`

## Verdict

PASS — unknown rulesets are rejected and `standard` resolves exactly as documented. `lat.md/architecture.md#Rulesets and comparability` and `lat.md/design-decisions.md#Realism behind data presence` are honored at this boundary.
