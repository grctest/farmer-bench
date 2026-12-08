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
- Re-verified: `species-husbandry.ts:519-537` (source-verified) -- `careHerd` is read at `:519` but the final write at `:536` is `Math.min(100, (herd.healthPct ?? 100) + profile.healthDelta)`, so the `recordCareTask` health delta is still discarded.
- Fix assessment: **Valid as written**. Using `careHerd.healthPct` is safe for chores that do not call `recordCareTask` (there `careHerd === herd`, so the result is unchanged). Regression scenario to add: `water_yard` on a herd already at 100 health must stay 100, not wrap or exceed it.

## Low - F12-04: collect_eggs tool text contradicts its handler

- Severity: **Low**
- Evidence class: **source-verified**
- File/symbol: `src/farmbench/tools/registry/species-husbandry.ts#perform_species_chore` description at line 48; handler `src/farmbench/engine/species-husbandry.ts` egg-lot creation at lines 415-444.
- Why: the provider-visible description says `collect_eggs (counting only, no saleable lot)`, but the handler mints an inventory egg lot (`EGG-CHORE-...`) with grade/origin/storage quality and draws product units. An agent relying on the schema text will mis-plan egg sales and storage.
- Exact fix: update the tool description to say it books a graded, origin-stamped egg lot and consumes accrued egg units; or, if counting-only is intended, remove the inventory mint. The description and handler must agree.
- Positive regression: laying flock with accrued units, collect_eggs, assert one egg lot with positive quantity and the units bucket reduced.
- Negative regression: no accrued units, collect_eggs returns `INSUFFICIENT_PRODUCTION` and creates no lot.
- Re-verified: `tools/registry/species-husbandry.ts:48` still says "counting only, no saleable lot"; the handler still mints `EGG-CHORE-...` with grade/origin/storage quality and draws units (`species-husbandry.ts:415-444`). Confirmed. Note this chore is poultry-only (`herd.speciesId !== 'layer'` rejects at `:354-360`), so it is outside the sheep persona but inside the shared tool surface.

## New findings (enhancement pass)

## NEW-01 (Low) -- `perform_species_chore` drops the engine's specific failure reason

- Severity: **Low**
- Evidence class: **source-verified**
- File/symbol: `src/farmbench/tools/registry/species-husbandry.ts#perform_species_chore` invoke (`:71-74`); engine failures at `src/farmbench/engine/species-husbandry.ts:456-461`, `:487-494`, `:393-399`.
- Why: the engine returns `PRECONDITION_FAILED` with `data.reason` ("no live guard to walk", "yard repair needs confined housing or an assigned structure", "no accrued egg units to collect"), but the registry wrapper discards `result.data` and returns only `{ herdId, choreId }`. The agent sees a generic code with no recovery hint, while sibling tools such as `crop-animal-expansion.ts:129` and `diversification.ts:295` forward `result.data`.
- Exact fix: return `{ state, code: result.code, data: { herdId, choreId, ...(result.data ?? {}) } }` in the failure branch.
- Positive regression: `walk_guardian_dogs` on a dead guard returns `PRECONDITION_FAILED` with `reason: 'no live guard to walk'`.
- Negative regression: a successful chore still returns `OK` with its normal payload, and no extra fields are fabricated when the engine supplies none.

## Enhancement pass summary

| ID | Severity | Disposition |
| --- | --- | --- |
| F12-03 | Medium | Confirmed at `species-husbandry.ts:519-537`; fix assessed valid as written. |
| F12-04 | Low | Confirmed at `tools/registry/species-husbandry.ts:48` vs `species-husbandry.ts:415-444`. |
| NEW-01 | Low | New -- registry wrapper drops `result.data` on chore failure (`tools/registry/species-husbandry.ts:71-74`). |

Counts: confirmed 2, corrected 0, invalidated 0, new 1. No finding was superseded. Runtime remains not re-probed.
