# Stage 1 — Orientation (conception to weaning, v4)

Breeding and calving state are readable; the downstream calf-crop pipeline is still not.

**Works.** `get_herd_status`, `get_herd_guide` and `get_advanced_reproduction_status` expose breeding state, gestation and due dates; calving and scheduled-parturition alerts reach observation (`src/farmbench/engine/observe.ts:1818-1853` in the current tree, via `observe-alerts.ts:924` and `observe-views.ts:1331-1343`).

**Still broken.** No colostrum-window alert (CW-07): `COLOSTRUM_WINDOW_DAYS = 1` (`src/farmbench/engine/livestock-nutrition.ts:21`) and observation has no `colostrum:window_open` field, so a missed window closes silently. Bought-bred herds have no `parturition` scheduled item (CW-09); only `breed` creates one (`registry-livestock-husbandry.ts:503`). Source-verified, runtime not re-probed.
