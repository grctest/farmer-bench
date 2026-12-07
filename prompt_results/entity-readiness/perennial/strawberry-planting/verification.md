# Verification — strawberry planting block

## Fixed evidence setup
- Seed `42` · current ruleset · opening "standard diversified farm" · horizon 365 days.
- Runtime: **not re-probed** (no dispatcher probe; no `bun test`, check chain or live provider).

## Verified (source-verified)
- `strawberry` in `PERENNIAL_PROFILES` (`perennial-blocks.ts:155-170`) and absent from `CROP_IDS`
  (`catalog/schemas.ts:43-61`); `plant_field` refuses block fields (`registry/field-work.ts:291-299`).
- One registry entry per tool name (`registry/perennial-blocks.ts:137-590`; uniqueness at
  `registry.ts:643-652`).
- Establishment preconditions/record/structure/single ledger post/pure rollback
  (`perennial-blocks.ts:328-428`); training factors effective (`:206-224,251-264,888-899`).
- Prune/thin windows (340–60 / 90–150), guards and posting (`:431-557`); unpruned ×0.85 (`:1286`).
- One-year bearing gate and same-year guard (`:863-870`); in-year harvest is possible for strawberry.
- Yield terms and clamp (`:1275-1318`); `biennialStrength` 0.05 (`:163`).
- Provisional marking and 50% haircut from `source-register.ts:1423-1439` / `provisional.ts:891-899`,
  applied at `perennial-blocks.ts:937-963` and carried to sale (`:1110-1121`); disclosed by
  `get_perennial_profiles` (`registry/perennial-blocks.ts:499-501`).
- Sale price from lot value, grade/lien/instant-sale gates (`:1001-1124`); shared refusal gate across
  donate/forced-sale/processing (`registry/community.ts:232-234`,
  `registry/market-channels.ts:172-183,650-669`, `registry/value-added-processing.ts:45-47`).
- NAV structure/write-down (`scoring.ts:276-298,368-372,584-590,700-722`); removal salvage and
  structure deletion (`perennial-blocks.ts:1193-1272`); generic wear
  (`finance/structure-wear-night.ts:15-32`).
- Frost exposure: strawberry −1 °C in `FROST_CROP_HARDINESS_C` (`water-rights.ts:1181,1197-1198`).
- Alerts/observation (`perennial-blocks.ts:1395-1518`; `observe-alerts.ts:1007-1035,3033-3048`;
  `observe-views.ts:3401-3402`); invariants (`invariants-extra.ts:485-502`).

## Not verified
- Dispatcher success and actual lot value at seed 42 (not probed).
- Opening cash/acreage of the standard scenario (not replayed); economics are arithmetic.
- Whether the 50% haircut is the "right" discount (no sourced trial).

## Queries used
- `grep` for `PERENNIAL_PROFILES|strawberry|FAST_BEARING`, `chillHours|chillingHours`,
  `FRUIT_REFUSED_GRADES|disposePerennialFruitLot|sellPerennialFruitLot`,
  `structureWriteDownCents|structureNavBasisCents`, `tolerancePct`.
- `python3` parse of `input-schema-fallbacks.json` for the perennial tool arg surfaces.
- Direct reads of perennial engine/registry, scoring, observe, water-rights, invariants.

## Evidence-class summary
| Class | Use |
|---|---|
| source-verified | all material claims and all findings |
| committed-artifact | provisional estimate text only |
| runtime-probed | none |
| historical | ST-01/ST-F ids used as cross-check only |

## Notes
- `lat.md` not modified and `lat check` not run, per the audit brief.
- The prompt's "salvage is age-based" documentation defect is **not reproduced** (current text says
  "no age adjustment", `registry/perennial-blocks.ts:442`; no such claim in `lat.md/crops.md`).
- ST-F1/F2/F3/F4 were treated as resolved per the prompt's notes and were not re-reported; the source
  confirms the provisional marker now reaches sale and the `crop_id` alias is admitted.
