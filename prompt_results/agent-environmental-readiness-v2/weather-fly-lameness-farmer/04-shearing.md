# Stage 4 - Shearing

Static re-audit; no runtime probe was run.

## What works (source-verified)

- Shearing is a paid annual action with a saleable wool lot, through either
  `husbandry_task task=shear` (`src/farmbench/tools/registry/animal-care.ts`,
  lines 649-662) or `shearWool`
  (`src/farmbench/engine/animal-enterprises.ts`, lines 268-297), both funnelled
  through `applyWoolClip` and gated by `woolLastShearYearIndex` plus the
  `WOOL-<year>-<herd>` lot id, so one clip cannot be double-credited
  (`livestock-husbandry.ts`, lines 2007-2074).
- `shearReliefActive(herd, clockOrdinal)` is true for `SHEAR_RELIEF_DAYS` =
  120 days after a recorded shear (`livestock-husbandry.ts`, lines 1774-1810).
- Shorn sheep pay a reduced fly penalty and zero fly mortality, with a notice
  (`programmePenalties`, lines 885-891).
- Heat intake recovery for shorn sheep is real and species-calibrated:
  `heatRecoveryShareFor('sheep')` returns `0.5` from
  `SPECIES_HEAT_RECOVERY_SHARE` (`src/farmbench/engine/livestock-ration.ts`,
  lines 994-1002 and 1046-1058), applied by `heatFactorForHerd`.
- `SHEAR_HEAT_RELIEF_MONTHS` is now read by the shear tool advisory
  (`animal-care.ts`, lines 856-863), as the prompt's note claims.

## Gaps for an agent

- **`SHEAR_HEAT_RECOVERY_SHARE` is dead.** It is defined at
  `livestock-husbandry.ts` line 1784 with no callers; the live share is
  `SPECIES_HEAT_RECOVERY_SHARE.sheep` in `livestock-ration.ts`. Two constants
  with the same value mean a future edit to one silently does nothing (Low;
  L3).
- **Relief is still a binary 120-day window.** Fleece regrowth is not modelled:
  relief is full on day 119 and zero on day 121, and the same clip amount is
  produced whenever in the year the shear happens (Low; L1, partially
  resolved).
- No shear-due alert, and `heatRelief` is only reported when `woolLb > 0`; the
  advisory does not state that relief expires after 120 days
  (`animal-care.ts`, lines 856-863).
- `manage_livestock action=shear` is documented (scope parsing at
  `registry-livestock.ts` line 385, `lat.md/tool-plumbing.md`) but no handler
  serves it, so it returns `VALIDATION_ERROR`; only `husbandry_task` and the
  dedicated shear tool work (Low; L10).

## Verdict

**Functional.** Shearing delivers real wool income, real heat-intake recovery
and real fly-penalty relief; the relief curve and one dead constant are the
remaining blemishes.
