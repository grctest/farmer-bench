# 50.3 Housing and stocking — functional

| Tool/schema | Registration | Handler | Mutation | Night caller | Persisted | Observation | Ledger/NAV | File:symbol | Gate |
|---|---|---|---|---|---|---|---|---|---|
| `get_herd_guide` `*` readOnly | housing entries `:754` | guide reader (`HOUSING_GUIDE_MATRIX`) | none | n/a | — | caps/guide per kind | none | `tools/registry/housing.ts:754`; `engine/housing.ts HOUSING_GUIDE_MATRIX/HOUSING_KINDS/HOUSING_FULL` | ✓ |
| `create_housing`, `move_herd`, `rotate_pasture`, `check_rotation`, `graze_paddock`, `assign_pasture` `M/A/E` | housing entries `:766-908` | housing handlers, `checkHousingCapacity` gate (`housing.ts:351` in tools; engine `housing.ts:533`) | housing/herd.pasture assignment mutations | livestock tick stocking leg | `state.housings`, `herd.housingId`, paddock rest dates | `HOUSING_FULL` overflow code; repair/enabling hints | build costs via structures seam | `housing.ts:766-930`; `housing-grazing.ts:77,99,114,131` | Executed ✓ |
| Stocking pressure (engine) | n/a | `stockingDensityAuHa/overstockingConditionPenalty/overstockingMortalityUplift/grazingDaysAvailable` | — | `livestock-tick.ts:1276-1292` folds condition+mortality | herd condition/head | notices | mortality value write-down | `housing-grazing.ts:77-135`; tick `:44-47` imports | Effective ✓ |

Verified: capacity enforced by `checkHousingCapacity` on buy/move paths (also `poultry.ts:357`, sales `:1795`); welfare space score uses the same caps (`HERD_HOUSING_CAPS`, `livestock-constants.ts`, lat `livestock-systems.md:91` — overstocking charged twice by design: welfare space 0 above cap + tick overstocking). Paddock 21-day rest/residual: `checkRotation/grazePaddock` in `engine/grazing.ts` (lat `:93` 21d/8cm) behind `check_rotation/graze_paddock` tools (`housing.ts:815,882`); prompt tool list also includes `assign_pasture` (`:906`) ✓ present.

Caveats: `overstockingConditionPenalty` also has a validity-only caller (`validity/metamorphic.ts:162`) but tick caller is the live one. Failed-barn headroom: capacity check rejects overflow rather than allowing negative headroom — agent recovery is `create_housing/move_herd` named in prompts/alerts (`observe-alerts.ts:1660`).

Gate: Exposed ✓ Reachable ✓ Executed ✓ Effective ✓ Observable ✓ Settled ✓ (build) Repeatable ✓.
