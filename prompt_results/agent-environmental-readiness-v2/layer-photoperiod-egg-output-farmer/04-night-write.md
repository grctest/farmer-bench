# Stage 4 - Night write

Does `advanceLayerProgramNight` post the egg lot once, with shell quality from feed and
health?

**Verdict: NO to the named symbol, YES to the loop.** `advanceLayerProgramNight` posts no
egg lot at all. The egg lot is minted by the `collect_eggs` chore, once per herd per day,
and shell quality does not come from feed or health.

## What `advanceLayerProgramNight` actually does

`src/farmbench/engine/poultry.ts`, lines 814-898, runs in the Night pass
(`src/farmbench/engine/labor-system.ts`, line 551) and only:

- promotes rearing batches to laying/finish after the grow-out days;
- clears molt after `MOLT_RECOVERY_DAYS` and restores +4 shell quality;
- aligns broiler herd age with the oldest cohort.

It never touches inventory, egg units or the ledger.

## Where the egg lot is really posted

- Accrual: the livestock tick adds egg units every tick via `layerProductionFactor`
  (`src/farmbench/engine/livestock-tick-helpers.ts`, lines 542-550).
- Settlement: `perform_species_chore chore=collect_eggs`
  (`src/farmbench/engine/species-husbandry.ts`, lines 346-435) refuses a second collect on
  the same day (`lastEggCollectDay` guard, lines 350-355), computes `dozens` from the
  accrued bucket and the laying head, mints `EGG-CHORE-<herd>-<year>-<day>` only if that id
  does not already exist (line 415-416), and stamps grade from `eggChoreGrade`.
- Automation can collect too: `src/farmbench/engine/automation-effects.ts` (lines 210-260)
  posts an inventory/livestock_sales entry at `EGG_CENTS_PER_DOZEN` (fallback 320 cents per
  dozen).

## Shell quality from feed and health

`eggChoreGrade` (`species-husbandry.ts`, lines 85-113) uses the bird-weighted
`batch.shellQualityPct` and housing kind. Shell quality changes only at registration,
placement, molt (-6) and molt recovery (+4); no feed quality or health input writes it
(`src/farmbench/engine/poultry.ts`, the only writers). The lens expectation is not met
(LPE-06).

## Consequences

- The prompt's named Night-write authority is not the settlement authority; an agent that
  only watches `advanceLayerProgramNight` sees no eggs (LPE-05).
- Collection is manual unless the automation asset is owned, so uncollected eggs age as
  floor eggs (broken/contaminated) and can be lost.
- The egg lot is `unit: 'egg'` with value `dozens * EGG_CENTS_PER_DOZEN`, and it enters
  inventory valued by `computeNav`, so the value leg (not cash) is live at collection.

## References

- Design intent: `lat.md/livestock.md#Poultry lifecycle and hatchery`.
- Source: `src/farmbench/engine/species-husbandry.ts` (`collect_eggs`),
  `src/farmbench/engine/automation-effects.ts#EGG_CENTS_PER_DOZEN`.
