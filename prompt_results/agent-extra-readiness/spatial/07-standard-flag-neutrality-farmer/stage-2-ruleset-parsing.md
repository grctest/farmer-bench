# Stage 2 — Ruleset parsing

Question: drive `parseRulesetId`; are unknown rulesets rejected and `standard` resolved exactly as documented?

## Source evidence

`parseRulesetId` does not exist in this source. The ruleset is no longer a user input:

- `RunConfigSelection` (`run-config.ts:19-47`) has no ruleset field (`lat.md/architecture.md#Rulesets and comparability`: "has no ruleset or compounding switch").
- `resolveRunConfig` hard-codes `rulesetId: 'realism_v1'` (`run-config.ts:241`).
- `RulesetId = 'realism_v1'` (`advanced-systems-state.ts:17-18`) makes any other value a type error.
- `assertAdvancedSystemsState` rejects a persisted `runConfig.rulesetId` that is defined and not `'realism_v1'` (`invariants-advanced-systems.ts:413`), so a tampered snapshot fails closed.
- `'standard'` remains a **difficulty tier** (`DifficultyTier`, `advanced-systems-state.ts:7`) and appears in `FALLBACK_*` tables (`run-config.ts:139-180`) for capital, parcel quality and shock multiplier.

## Assessment

Unknown rulesets are rejected structurally (type + invariant), and `standard` is not a ruleset at all. The documented behaviour in `lat.md/architecture.md#Rulesets and comparability` matches the source. A `parseRulesetId` probe cannot be run because the symbol is absent; this is a stale reference, not a defect.

Runtime behavior: **not re-probed**.
