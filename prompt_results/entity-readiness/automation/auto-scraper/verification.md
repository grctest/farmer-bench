# Verification - auto scraper

## Method

Source-first audit of the current tree. Verified in this session:

- `AUTOMATION_ASSET_PROFILES.auto_scraper` = 4,000,000c / 240,000c / 2 kW / 1 h saved / 0.25 h hands / min 60 head / rule `overnight_work_continuation` (`automation-profiles.ts`).
- `applyAutomationEffect` case `auto_scraper` -> `autoScraping`, which sets `manureKg = max(0, manureKg * 0.6)` and emits a notice (`automation-effects.ts:296-330`).
- No health/welfare/storage mutation in that branch; `manureKg` is not read by the tick for health (`livestock-tick.ts` only accrues and persists it).
- `MANURE_HANDLING_CENTS_PER_HEAD_DAY` is per head (`livestock-constants.ts`).
- Purchase gates, rule binding, Night advisory/power paths, wear/service, power load and observation are shared with the audited automation framework.

## Not verified

- Any runtime execution or economic outcome (no probe).
- Automation asset resale.
- The session filesystem intermittently returned I/O errors; retries succeeded where results are cited.

## Enhancement pass

Re-verified in this pass (source-verified, no runtime probe; fixed setup if one were authorised: seed 42, current ruleset, "standard diversified farm", 365 days):

- AS-F01: `src/farmbench/engine/automation-effects.ts:296-324` still multiplies `manureKg` by 0.6 (313) with no health/welfare/storage mutation; `MANURE_HANDLING_CENTS_PER_HEAD_DAY = 1` (`livestock-constants.ts:53`); manure catalog price 2c/kg (`catalog/data/products/livestock.json:194-208`).
- AS-F02: live callers at `tools/registry/operations.ts:768-769,864-866` and `engine/observe-views.ts:3391,3431`.
- Resale: `tools/registry/operations.ts:685-705` -> `engine/automation-assets.ts#sellAutomationAsset` (505-572); the stage-09 "no resale handler traced" claim is corrected.
- New NEW-01: shared `overnight_work_continuation` rule kind across `auto_scraper`, `egg_collector` and `grain_dryer_controller` (`automation-profiles.ts`), first-match binding in `assetForRule` (313-328), execution at `automation.ts:682-739,745-783`.

Queries used: `assetForRule`, `sellAutomationAsset`, `sell_automation`, `ruleKind`, `manureKg`, `MANURE_HANDLING_CENTS_PER_HEAD_DAY`, plus direct reads of the cited files.

Could not re-verify: runtime execution, economic outcome, and the scraper's full-year manure mass balance (no dispatcher probe authorised).

Evidence-class summary: all enhancement findings are source-verified; none is runtime-probed or committed-artifact.
