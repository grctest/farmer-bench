# Stage 3 — Housing and stocking (v4)

**Fixed (WP-01).** `herdWelfare` now looks up `herd.housingId` in `state.housings` and consumes `HOUSING_GUIDE_MATRIX[kind].welfareHousingPoints` (`engine/livestock-welfare.ts:98-106`); the fallback uses the purchase-time `herd.housing === 'range'` string only when no housing record exists. `ranging` is keyed to `housingScore >= 20` (`:107`), so a physical move to a high-band housing now changes the welfare score and issue list. `HOUSING_GUIDE_MATRIX` is published with points 20/12/10 (`engine/housing.ts:128-214`), and `get_herd_status` now reports `welfareHousingPoints` for the assigned housing (`tools/registry/foundation.ts:272-282`).

**Reachable.** `create_housing`, `move_herd` and `rotate_pasture` are registered; `move_herd` validates capacity and fence state (`tools/registry/housing.ts:217-311`).

**Still open (WP-09).** The stale "no tick/tool callers" comment at `engine/housing-grazing.ts:2-7` incorrectly describes stocking/grazing as unwired. Source-verified, runtime not re-probed.
