# Stage 5 - Effect on persisted state

**Verdict: Partially functional. EG-M1 (Medium): a contaminated lot has no lawful cure.**

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| Branch dispatches | Pass | source-verified | `automation-effects.ts#applyAutomationEffect` (801-847) -> `autoEggCollection` (810-811) |
| Real herd mutation | Pass | source-verified | layer `productUnits` reduced; floor-egg state cleared (210-239)
| Real lot created | Pass | source-verified | `inventory` gets `AUTO-EGG-<link|all>-<year>-<day>` with product `eggs`, unit `egg`, quantity, value, origin (264-286)
| Published per-head draw | Pass | source-verified | `AUTO_EGG_DOZENS_PER_HEAD = 0.08` (60), applied at 220-226 (0.08 dozen = 0.96 eggs/head)
| Bounded by accrued production | Pass | source-verified | `Math.min(floor(productUnits), floor(head*0.08*12))` (220-226) - cannot mint more than the tick accrued
| Value from catalog constant | Pass | source-verified | `EGG_CENTS_PER_DOZEN` from the products catalog with a 320 fallback (69-72); used at 245
| Ledger posting | Pass | source-verified | inventory debit / livestock_sales credit (246-258)
| Idempotent per day and scope | Pass | source-verified | lot id check (202-205)
| Two collectors do not double-collect | Pass | source-verified | unlinked ones share the `all` lot id; linked ones scope to different herds (202-205)
| Contaminated lot qu arantined | Pass | source-verified | `grade: 'contaminated'`, `quarantined: true`, `hazardAssay: 'contaminated'` (277-280)
| Contamination observable by the disposal gate | **Fail** | source-verified | `food-safety.ts#eggLotContaminationShare` reads `eggContaminationPct` from the lot or `storageQuality` (514-531); the collector stamps neither, so `dispose_contaminated_eggs` (779-785) refuses `LOT_NOT_CONTAMINATED`
| Quarantine block names a working tool | **Fail** | source-verified | `lotGradeHoldQuarantineBlock` returns `UNSOUND_LOT` with `enablingTool: 'sample_lot'` (568-570); `sample_lot` is a specialty identity tool (`tools/registry/markets-specialty.ts:625-692`) and cannot clear the quarantine
| Revenue recognized for an unsaleable lot | **Partial** | source-verified | `livestock_sales` credit is posted at collection (250-257) while the lot is quarantined and NAV still counts its value (`scoring.ts` inventory sum)

## EG-M1 detail

The collector computes `contaminated` from the herd's `floorEggContaminationPct` (230) and records it in `grade`/`quarantined`/`hazardAssay`, but the egg-specific contamination authority reads a different field. The sale gate blocks the lot (quarantined), the disposal tool refuses it, and the suggested `sample_lot` does not touch food-safety state. The lot's value stays in NAV and its revenue already hit `livestock_sales`.

## Fix

`src/farmbench/engine/automation-effects.ts#autoEggCollection`: stamp `eggContaminationPct` (or `storageQuality.eggContaminationPct`) on the lot from the same herd share used for the `contaminated` flag, and make `lotGradeHoldQuarantineBlock` for egg lots point to `dispose_contaminated_eggs`. Consider recognizing revenue only for the saleable portion.

- Positive regression: a contaminated collection creates a lot with `eggContaminationPct > 0`; `dispose_contaminated_eggs` accepts it and removes it at the posted cost.
- Negative regression: a clean collection creates a grade-A lot with no quarantine that sells normally, and the second collector the same day is a no-op.

## Scope note

**EG-L6:** an unlinked collector applies to every layer herd (`scopedHerds` fallback, 81-90); a farm with no layer herd returns silently (198). Document the scope and add a no-op note.
