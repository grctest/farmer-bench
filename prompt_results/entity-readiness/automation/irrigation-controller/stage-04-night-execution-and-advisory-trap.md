# Stage 4 — Night execution and advisory trap (`irrigation_controller`)

**Stage verdict:** partial — see findings. Evidence class for every row below: source-verified unless stated.

## Evidence matrix

| Claim | Source symbol | Evidence | Status |
| --- | --- | --- | --- |
| Night caller is live in standard systems | systems.ts#createStandardSystems, scheduler/index.ts#createSchedulerSystem | source-verified | pass |
| default seed farmbench; context seed forwarded | automation.ts#runNightAutomations (lines 376-383), scheduler/index.ts (lines 1857-1862) | source-verified | pass |
| no asset → no_execution_seam, advisory notice | automation.ts#runNightAutomations (lines 531-545) | source-verified | pass |
| one execution per asset per night | automation.ts#runNightAutomations wornAssets set | source-verified | pass |

## Complete trace

- **Caller chain:** `runTick` → standard `scheduler` system → `createSchedulerSystem.run` → on `completedClock.phase === "night"`, `runNightAutomations(state, completedClock, context.seed)`. [source-verified]
- **Seed:** default `'farmbench' (engine default; standard scheduler passes the run seed)`. [source-verified]
- **Guard:** with no bound serviced asset for `irrigation_timer`, the rule is advisory only (`no_execution_seam`); with a bound asset but no power, `power_unavailable`; an unbound installed asset records `no_enabled_rule`. [source-verified]
- **Execution:** `automation-effects.ts#autoIrrigationTuning (lines 325-373) and automation.ts#runNightAutomations (lines 397-521)` is reached through `executeAutomationAsset` only for a bound, powered, serviced asset; notes are published as `AUTOMATION_EXECUTED` notices. [source-verified]
- **Critical gap:** the irrigation_controller asset is never bound because timer rules are skipped in `boundAssetIdsForRules` (finding I-F1). [source-verified]

## Findings on this stage

**I-F1 — [Critical] Irrigation controller asset effect never executes at Night**

**Evidence (source-verified).** `AUTOMATION_ASSET_PROFILES.irrigation_controller.ruleKind = "irrigation_timer"`. In `automation.ts#runNightAutomations`, the rule loop handles `irrigation_timer` by creating a work order and `continue`s at line 521 before `assetForRule`; the asset loop only executes assets in `boundAssetIdsForRules(next)`, and `automation-assets.ts#boundAssetIdsForRules` explicitly skips every `irrigation_timer` rule (line 323). `applyAutomationEffect` has no other live caller besides `executeAutomationAsset`. Therefore `autoIrrigationTuning` is unreachable and the advertised +2 uniformity/night never persists.

**Exact fix.** In `boundAssetIdsForRules`, stop skipping `irrigation_timer` rules so an enabled timer with an `assetId` (or a legacy scope match) binds the irrigation_controller asset; ensure the timer rule branch in `runNightAutomations` does not suppress that asset execution, or call `executeAutomationAsset` for the bound controller in the timer branch.

**Regression — positive.** Buy a pivot controller, bind an enabled `irrigation_timer` rule to its assetId, run a Night, and observe `pivotUniformityPct` rise by 2 (capped at 100) with an AUTOMATION_IRRIGATION_TUNED note.

**Regression — negative.** With no enabled rule (or a dryland field with no pivot), the asset reports `no_enabled_rule` / `AUTOMATION_NO_PIVOT` and `pivotUniformityPct` is unchanged.

**I-F2 — [Medium] set_automation accepts an irrigation assetId binding the Night loop ignores**

**Evidence (source-verified).** `operations.ts#set_automation` (lines 431-460) validates `assetId` against `AUTOMATION_ASSET_PROFILES[asset.kind].ruleKind` and stores it on the rule. For an `irrigation_timer` rule this binding is accepted, but `runNightAutomations` never reads `rule.assetId` in the timer branch and `boundAssetIdsForRules` skips the kind — the binding is inert.

**Exact fix.** Either make the timer branch consume `rule.assetId` to run the controller tuning (with I-F1), or reject `assetId` on `irrigation_timer` rules in `set_automation` with a specific VALIDATION_ERROR so the agent is not misled.

**Regression — positive.** After the fix, a timer rule carrying a valid controller assetId produces both the proposed work order and the tuning effect.

**Regression — negative.** A timer rule with an unknown or mismatched assetId is refused before any rule is persisted.


## Evidence accounting

- Source-verified: direct reads of `src/farmbench/**` and `lat.md/**` on the current tree.
- Runtime-probed: none (no dispatcher probe authorized).
- Committed-artifact: `CHANGELOG.md` remediation entries are dated context only.
- Historical: prior audit labels were formed only after this source trace; stale claims are listed in `verification.md`.
