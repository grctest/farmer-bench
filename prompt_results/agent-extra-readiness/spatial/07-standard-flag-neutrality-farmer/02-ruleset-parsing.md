# 2 — Ruleset parsing

`parseRulesetId` fails closed on unknown values and is reached from the CLI boundary; `standard` resolves exactly as documented.

- `[SOURCE]` `src/farmbench/engine/run-config.ts:82,98-103`: `VALID_RULESETS = {'standard','realism_v1'}`; anything else throws `RangeError('--ruleset must be one of standard, realism_v1.')`. `resolveRunConfig:251-254` independently rejects unknown rulesets with `unknown ruleset: …`.
- `[PROBE]` `parseRulesetId('standardish')` → `RangeError: --ruleset must be one of standard, realism_v1.`; `parseRulesetId('standard')` returns `'standard'`.
- `[SOURCE]` Live caller chain: `src/farmbench/cli/commands/run.ts:265-268` dynamically imports and calls `parseRulesetId(ruleset)` only when the flag is present; `resolveRunConfig` is called by `createRun` via `facade.ts:121-150`. `parseSpatialCellM` (`run-config.ts:113-119`) admits only `1|5|10` and is called at `cli/commands/run.ts:270`.
- `[SOURCE]` `isCanonicalStandardConfig` (`run-config.ts:318-335`) gates whether a resolved config is stamped onto hashed state; its live caller is `facade.ts:160`.

**Works:** rejection is loud and the canonical default is accepted. **Broken for an agent:** no tool exposes a `parse_ruleset` probe; a malformed flag is a CLI error, not an observable tool result. **Fix:** mirror the parser in a read-only `get_run_config` tool so an agent can preflight flags before committing a season.
