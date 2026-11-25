# Stage 3 — Winter ration and housing

**Verdict: Fully ready.** The winter ration tool, real inventory settlement and the reconciled housing move all exist and are reachable.

## What works

- `src/farmbench/tools/registry/field-work.ts:1251-1304` registers `get_winter_ration`, returning `{herdId, speciesId, housing, tMinC, ration, enablingTool:'manage_livestock', heatingEnablingTool:'manage_water_ops', shelterEnablingTool:'move_herd'}`; it defaults `tMinC` to the run's weather and accepts `silageQuality`/`shelterKind` overrides.
- `src/farmbench/tools/registry/housing.ts#invokeMoveHerd` (`:255-317`) checks capacity/fences then writes `housingId`, `housing` and `shelterKind` together via `herdHousingSeams` (`src/farmbench/engine/housing.ts:53-65`), closing the prior three-seam drift.
- Winter stored feed is consumed by `topUpWinterReserve` and debited from inventory in the Night tick (`livestock-tick.ts:784-802`), so under-feeding shows up as reduced `feedSufficiency`, health and mortality.
- Water freeze for winter housing is computed from the same `waterFreezeFraction` (`grazing.ts:470`), so a confined herd's ration math shows zero frozen fraction.

## What is broken / missing for an agent

- `winterRationForHousing` assumes `housing === 'confined'` means heated water (`grazing.ts:469`), while the drinkable-water path uses `waterQuality.heated` OR `waterOps.heatedTroughs` (`livestock-tick-helpers.ts:195-204`). `move_herd {heated:true}` changes `shelterKind` only, not `waterQuality.heated`, so the two paths still disagree.
- No single "winter readiness" view combines ration need, bedding stock, housing headroom and heater state; the agent must join four tools.

## How to fix

- Introduce one `effectiveWaterHeated(herd, housing, waterOps)` helper used by both `winterRationForHousing` and `waterAvailabilityForHerd`, and have `move_herd` write `waterQuality.heated` when the target facility is heated.

## Citations

`lat.md/livestock-systems#Housing and grazing`; `lat.md/community-welfare#Housing and pasture`; `lat.md/land-water#Water operations`; `src/farmbench/tools/registry/field-work.ts:1251-1304`; `src/farmbench/tools/registry/housing.ts:255-317`; `src/farmbench/engine/housing.ts:53-65`; `src/farmbench/engine/grazing.ts:458-500`; `src/farmbench/engine/livestock-tick.ts:784-802`.
