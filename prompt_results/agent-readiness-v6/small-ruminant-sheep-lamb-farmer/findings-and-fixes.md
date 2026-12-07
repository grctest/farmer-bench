# Findings and fixes

Ranked by severity. Every finding is source-verified against the current tree.

## Medium - F12-03: species chore overwrites the care task's health recovery

- Severity: **Medium**
- Evidence class: **source-verified**
- File/symbol: `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` (final herd write at lines 519-537).
- Why: for chores that call `recordCareTask` (`manage_litter` -> bedding, `hoof_check` -> foot_trim, `parasite_check` -> deworm, `water_yard` -> water), the care helper updates `careHerd.healthPct` by the care spec's `healthDelta`. The final object spreads `careHerd` but then sets `healthPct` from the **original** `herd.healthPct` plus only the chore's `profile.healthDelta`. The care recovery is discarded, so the paid chore under-heals and the ledger charge buys less than the published care effect.
- Exact fix: compute `healthPct` from `careHerd.healthPct` (the post-care value) and apply only the chore's additional delta once, e.g. `Math.min(100, (careHerd.healthPct ?? 100) + profile.healthDelta)`. Do not re-add a delta already applied by `recordCareTask`.
- Positive regression: sheep with 70 health, hoof_check, assert final health is 70 + foot_trim(1) + hoof_check(2) = 73 (or the documented combined value), and cash falls by the published chore cost.
- Negative regression: same call twice in one phase returns `PRECONDITION_FAILED` and posts no second charge or second health gain.

## Low - F12-04: collect_eggs tool text contradicts its handler

- Severity: **Low**
- Evidence class: **source-verified**
- File/symbol: `src/farmbench/tools/registry/species-husbandry.ts#perform_species_chore` description at line 48; handler `src/farmbench/engine/species-husbandry.ts` egg-lot creation at lines 415-444.
- Why: the provider-visible description says `collect_eggs (counting only, no saleable lot)`, but the handler mints an inventory egg lot (`EGG-CHORE-...`) with grade/origin/storage quality and draws product units. An agent relying on the schema text will mis-plan egg sales and storage.
- Exact fix: update the tool description to say it books a graded, origin-stamped egg lot and consumes accrued egg units; or, if counting-only is intended, remove the inventory mint. The description and handler must agree.
- Positive regression: laying flock with accrued units, collect_eggs, assert one egg lot with positive quantity and the units bucket reduced.
- Negative regression: no accrued units, collect_eggs returns `INSUFFICIENT_PRODUCTION` and creates no lot.
