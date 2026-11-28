# 07 — Notice seam

## Question
Do most rule kinds emit `no_execution_seam` notices instead of proposing work orders?

## Documented intent
`lat.md/scheduler.md:61` acknowledges `no_execution_seam` for a rule with no serviced asset and `needs_activation` for irrigation; the prompt asks which kinds propose work orders.

## Source-verified trace
`src/farmbench/engine/automation.ts:397-520`: only `irrigation_timer` creates a work order (`createWorkOrder` at `:503`, `proposed`, `needs_activation` reason at `:518`). The other five kinds require `assetForRule` (`:525`); with no asset they push `applied:false, reason:'no_execution_seam'` (`:531-537`) and append an `AUTOMATION_RULE_ADVISORY` notice (`:538-544`). With an asset they call `executeAutomationAsset`, which applies an asset effect — still not a work-order proposal. `boundAssetIdsForRules` (`automation-assets.ts:318-335`) governs the second loop.

## Verdict
**CONFIRMED (Medium, by design but agent-relevant).** 5 of 6 kinds are advisory-only until a purchased, serviced, powered asset exists. The docs now state this, so it is not a hidden defect, but an agent that registers those rules without capital will see notices, not work.

## Fix
Add an explicit `advisory_only` / `execution seam` field to `get_automation_status` and the registration result so agents do not wait for work that never appears.

**Evidence:** source-verified (`automation.ts:397-544`, `:588-626`, `advanced-systems-state.ts#AUTOMATION_RULE_KINDS`, `scheduler.md:61` committed-artifact).
