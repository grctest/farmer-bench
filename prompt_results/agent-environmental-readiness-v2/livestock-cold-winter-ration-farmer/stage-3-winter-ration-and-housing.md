# Stage 3 — Winter ration and housing

**Question:** do `winterRationForHousing`, housing placement and rations mutate state rather than just warn?

## Source-verified mechanics

- `winterRationForHousing({ speciesId, housing, cropYearDay, tMinC, silageQuality? })` (`src/farmbench/engine/grazing.ts:459-501`) returns `winterActive` (`!isPastureGrowingSeason`), hay/silage kg/head/day, bedding kg/head/day, `frozenWaterFraction` and `iceBreakingHoursPerDay`.
- The tick consumes it at `src/farmbench/engine/livestock-tick.ts:993-1020`, setting `feedNeedPerHead = storedPerHeadDay / 4` and topping up the reserve from inventory via `topUpWinterReserve` (`:1008-1018`), which debits real inventory and charges `winterTopUpCents`.
- Housing is persisted on `herd.housingId` / `herd.housing` through `move_herd` (`src/farmbench/tools/registry/housing.ts:282-376`), which checks capacity and paddock fence state. `get_winter_ration` exposes `housing` and `shelterEnablingTool: 'move_herd'`.
- `herdDiscipline` adds separate housing-condition pressure via `HERD_HOUSING_CAPS` density (`livestock-husbandry.ts:213,891-894`).

## Gaps / broken

- `winterRationForHousing` sets `heated = housing === 'confined'` (`grazing.ts:470`), so every confined herd is assumed to have heated water even when no `installTroughHeater` purchase exists; `frozenWaterFraction` is then 0 and `iceBreakingHoursPerDay` is 0. Range herds always face freezing water regardless of a purchased trough heater on the herd seam. Housing and water-heating are distinct economics in `water-operations.ts`, so this is a conflation.

**Verdict:** works — ration and top-up are real state/ledger mutations; water-heating assumption is a modelling gap. **Runtime-probed: none.**
