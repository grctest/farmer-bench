# Stage 4 - Growth or milk reach

A complete ration must change `dailyGainCeilingKg` or milk components through the live species ration path, not just a notice.

**Verdict: Partial.**

## Evidence matrix

| Gate | Status | Evidence class | Exact source evidence |
| --- | --- | --- | --- |
| Ration completeness reaches live growth | Pass | source-verified | `herdDiscipline` multiplies `gainMultiplier` by `completeness.outputMultiplier` (`src/farmbench/engine/livestock-husbandry.ts:302-303`); `src/farmbench/engine/livestock-tick.ts:558-564` applies `discipline.gainMultiplier` to `gainKg` |
| Ration completeness reaches live milk volume | Pass | source-verified | `livestock-husbandry.ts:304-309` multiplies `yieldMultiplier`; `livestock-tick.ts:1589` passes it to `productUnitsPerHead` (`src/farmbench/engine/livestock-tick-helpers.ts:512-540`) |
| Growth ceiling is a real cap | Pass (per-head detail) | source-verified | `src/farmbench/engine/livestock-growth.ts#dailyGainCeilingKg:179-191`; `src/farmbench/engine/livestock-cohorts.ts#advanceAnimalsGrowth:660-694` caps gain by `ceiling * 0.25 * feedShare`; herd aggregate grows through the calibrated FCR (`lat.md/livestock-systems.md#Nutrition and growth`) |
| Milk fat/protein respond to ration | **Fail** | source-verified | `src/farmbench/engine/dairy-operations.ts#deriveMilkComponents:1190-1223` reads only `daysInMilk`, `scc`, `mastitisCases` and returns `rationBasis: 'volume-only'`; `#milkSettlementMultiplier:1232-1269` prices those components |
| TMR top-dress is earned by feeding | **Fail** | source-verified | `mix_tmr` stamps `fedTMRUntilDay/Year` on a dairy herd with no feed performed (`src/farmbench/tools/registry/inputs.ts:1135-1159`); `feed` stamps it whenever `lot.productId === 'tmr-ration'` regardless of completeness (`src/farmbench/tools/livestock/registry-livestock.ts:933-996`) |
| Top-dress reaches yield | Pass | source-verified | `src/farmbench/engine/livestock-tick-helpers.ts:527-532` applies `1.1` while the stamp is live, inside `productUnitsPerHead` |

## Full trace

- **Public tool:** `manage_livestock action=feed`; `mix_tmr`.
- **Handler:** `registry-livestock.ts:520-1148`; `inputs.ts:657-1192`.
- **Mutation:** `feedLot.components`, `rationOutputDebitPct`, `lastRationChange*`, `fedTMRUntil*` (`registry-livestock.ts:970-996`); mixed lot and herd stamp (`inputs.ts:1105-1159`).
- **Night caller:** `herdDiscipline` from `livestock-tick.ts:821-832`; milk units from `productUnitsPerHead` at `livestock-tick.ts:1573-1596`; per-head growth at `livestock-cohorts.ts:660-694`.
- **Observation:** `outputMultiplier`, `rationCompleteness`, `missingComponents` (`registry-livestock.ts:1060-1090`); `tmrMixing` (`observe.ts:3350-3375`); milk settlement readouts carry the component basis (`dairy-operations.ts:1232-1269`).
- **Ledger effect:** feed expense at consumption (`livestock-tick.ts:682-704`); milk sale settles through `milkSettlementMultiplier` (`dairy-operations.ts:924`, `1450`).
- **Source symbols:** `herdDiscipline`, `dailyGainCeilingKg`, `advanceAnimalsGrowth`, `deriveMilkComponents`, `milkSettlementMultiplier`, `productUnitsPerHead`.
- **Evidence class:** source-verified.

## Analysis

The ration is consequential: completeness scales gain and milk volume in the live Night path, and the per-head growth path really caps gain by `dailyGainCeilingKg`. It is not component-consequential. Fat and protein are derived from stage of lactation and udder health only, so a better ration cannot raise the settlement multiplier beyond the volume it already moves. The `1.1` top-dress is also not tied to a completed feed: mixing a lot stamps it, and feeding a 0.75-scored label stamps it too, so the boost can be collected while the ration is incomplete.

## Stage findings

- **TMR-05 (Medium):** the 7-day dairy top-dress is granted without feeding and regardless of completeness.
- **TMR-06 (Medium):** milk fat/protein are `volume-only`; the ration never reaches the component leg of settlement.
