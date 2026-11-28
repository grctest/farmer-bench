# Stage 2 — Housing and siting

Verdict: works. Evidence: source-verified.

Best: managed pasture plus hay barn; worst: overstocked/overgrazed pasture, over-cap barn, flood/heat-prone site. `HERD_HOUSING_CAPS.beef_cow_calf = 40` (`livestock-constants.ts:53`) mirrors the buy cap and is consumed by tick/welfare (`livestock-tick.ts:235,891`, `livestock-welfare.ts:93`). Grazing rotation is real state: `grazing.ts#PADDOCK_REST_DAYS_REQUIRED = 21`, `RESIDUAL_MIN_CM = 8`, `checkRotation`/`grazePaddock`/`restPaddockGrowth` with `PARASITE_DECAY_PER_REST_DAY = 0.95` (`lat.md/livestock-systems.md#Housing and grazing:51-55`), and overstocking lowers condition via `housing-grazing.ts#overstockingConditionPenalty`.

Heat/THI is computed from shared weather (`heatIntakeFactor` at tick) and `observe-views.ts#heatStressIndex`; the dedicated breeding-side penalty is C-F1. Barn capacity and facility choice reach `buyLivestock` through `facilityId` (`:1582-1599`).
