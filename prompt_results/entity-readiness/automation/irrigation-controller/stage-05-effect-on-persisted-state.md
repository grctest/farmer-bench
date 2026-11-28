# Stage 5 — Effect on persisted state (`irrigation_controller`)

**Stage verdict:** partial — see findings. Evidence class for every row below: source-verified unless stated.

## Evidence matrix

| Claim | Source symbol | Evidence | Status |
| --- | --- | --- | --- |
| Effect: TWO DISTINCT PATHS: `autoIrrigationTuning` adds AUTO_IRRIGATION_UNIFORMITY_GAIN = 2 points | automation-effects.ts#autoIrrigationTuning (lines 325-373) and automation.ts#runNightAutomations (lines 397-521) | source-verified | partial |
| Effect notes are bounded and idempotent | automation.ts#applyAssetEffect / automation-effects.ts | source-verified | pass |
| notice-only kinds are honest | automation-effects.ts camera/generator branches | n/a | n/a |

## Complete trace

- **Effect:** TWO DISTINCT PATHS: `autoIrrigationTuning` adds AUTO_IRRIGATION_UNIFORMITY_GAIN = 2 points/night to tracked pivots (AUTOMATION_NO_PIVOT when none); the separate `irrigation_timer` rule emits a proposed `irrigate_run` work order at `triggerPct ?? 40` and `amount ?? 6` mm, which needs `activate_work_order`. [source-verified]
- **Symbol:** automation-effects.ts#autoIrrigationTuning (lines 325-373) and automation.ts#runNightAutomations (lines 397-521); note code `AUTOMATION_IRRIGATION_TUNED / needs_activation`. [source-verified]
- **Persisted delta:** `field.pivotUniformityPct` is the tuning delta; `irrigate_run` + `irrigate_field` effectData is consumed by crop-completion.ts / crop-zone-commit.ts / machinery-system.ts to apply field water. Tuning is NOT field water. [source-verified]
- **Settlement:** any posted ledger entry derives cash from `accountBalanceCents`; no caller price or quantity enters the effect. [source-verified]
- **Work gate:** the effect refuses to run when its target seam is absent (no feed / no pivot / no wet lot / no layers) and either idles or emits a no-op note. [source-verified]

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
