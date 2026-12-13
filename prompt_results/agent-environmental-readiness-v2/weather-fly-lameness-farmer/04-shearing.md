# Stage 4 - Shearing

`shearReliefActive`, `SHEAR_HEAT_RECOVERY_SHARE`, and whether shearing
actually delivers heat and fly relief.

## What works

- Shearing is exposed and pays: the shear tool settles wool pounds and
  value (`livestock-husbandry.ts#shearingYield`, `1806-1826`) through
  `animal-care.ts` and reports `heatRelief` from `SHEAR_HEAT_RELIEF_MONTHS`
  (`animal-care.ts:838-844`).
- `shearReliefActive` (`livestock-husbandry.ts:1811-1824`) is read by the heat
  factor (`heatFactorForHerd` `shorn` at `230-243`) and by the fly penalty
  (`programmePenalties` `shornSheep` at `896-902`), so a shorn sheep does get
  heat-intake recovery and reduced fly penalty/mortality for 120 days.
- The relief is sheep-gated, so other species stay byte-identical.

## What is broken or missing

1. **`SHEAR_HEAT_RECOVERY_SHARE` is a dead published constant.** The share
   actually used is `SPECIES_HEAT_RECOVERY_SHARE` through
   `heatRecoveryShareFor` (`livestock-ration.ts:873-875, 1040-1047`); the
   husbandry constant (`livestock-husbandry.ts:1795`) has no reader anywhere in
   `src/`. Anyone quoting it reports a relief different from the engine.
   Severity: Low.
2. **The relief window ignores the published relief months.**
   `shearReliefActive` grants a flat `SHEAR_RELIEF_DAYS` = 120 from the shear
   date regardless of season. `SHEAR_HEAT_RELIEF_MONTHS` is read only for the
   tool's advisory boolean, not by the engine. Shearing in a cold month still
   suppresses fly mortality 120 days later, and the tool label can disagree
   with the engine's relief. Severity: Medium.
3. **No shear status in the herd observation.** The agent sees the relief only
   indirectly through the fly band; days remaining are not published (stage 1).

## Fixes

- Delete `SHEAR_HEAT_RECOVERY_SHARE` or make `heatRecoveryShareFor` read it for
  sheep so one published number drives the behavior.
- Make the relief predicate season-aware (relief only inside
  `SHEAR_HEAT_RELIEF_MONTHS`, or scale it by months remaining), and publish
  `shearReliefDaysRemaining`.
- Publish the next shear window and the expected wool value in the status read.
