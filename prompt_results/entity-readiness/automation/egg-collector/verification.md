# Verification - egg collector

## Method

Source-first audit of the current tree. Verified in this session:

- Profile: 3,200,000c / 200,000c / 2 kW / 1.25 h saved / 0.5 h hands / min 200 head / layer only / rule `overnight_work_continuation` (`automation-profiles.ts`).
- `autoEggCollection` (`automation-effects.ts:160-255`): layer scoping, `AUTO-EGG-<year>-<day>` once-per-day guard, cap `head * AUTO_EGG_DOZENS_PER_HEAD (0.08) * 12`, `collectableEggUnits` with broken %, contamination flag, floor-egg/broody resets, catalog-derived `EGG_CENTS_PER_DOZEN`, balanced ledger pair, lot `grade` and `storageQuality` but no `origin`.
- Manual collect lot (`registry-livestock.ts#collectLivestock`) uses `eggLotGrade(herd, state)` and stamps `origin`.
- Shared purchase gates, Night advisory/power, wear/service, load and observation.

## Not verified

- Any runtime execution or economic outcome (no probe).
- Asset resale.
- The session filesystem intermittently returned I/O errors; retries succeeded where results are cited.

## Enhancement pass

Re-verified in this pass (source-verified, no runtime probe; fixed setup if one were authorised: seed 42, current ruleset, "standard diversified farm", 365 days):

- `autoEggCollection`: `src/farmbench/engine/automation-effects.ts:160-253`; daily lot id guard 171-174; cap 188-194; contamination/grade 227-243; `AUTO_EGG_DOZENS_PER_HEAD = 0.08` (43); `EGG_CENTS_PER_DOZEN` (52-55).
- Manual contrast: `src/farmbench/tools/livestock/registry-livestock.ts:1135-1156` (`eggLotGrade`), 1739-1771 (catalog value + inventory/livestock_sales pair), 1947-1993 (lot with grade and origin).
- Sale pricing: `src/farmbench/tools/livestock/registry-livestock-sales.ts:217-274` (`eggLotShellMultiplier`, `eggShellQualityMultiplier`), 557-583 (`gradeMultiplier` composition).
- Profile and gates: `automation-profiles.ts:136-147`; `automation-assets.ts:146-239`.
- Rule binding: `assetForRule` (`automation-assets.ts:313-328`); `set_automation` (`tools/registry/operations.ts:358-495`); Night asset pass (`automation.ts:745-783`).

Queries used: `eggLotGrade`, `eggShellQualityMultiplier`, `collectableEggUnits`, `AUTO-EGG`, `ruleKind`, plus direct reads of the files above.

Could not re-verify: runtime execution and the economic result (no probe). The flock-size gate at 200 layers was read, not exercised.

Evidence-class summary: all enhancement findings are source-verified; none is runtime-probed or committed-artifact.
