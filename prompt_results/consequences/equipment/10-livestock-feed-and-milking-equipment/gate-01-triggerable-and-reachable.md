# Gate 1 - Triggerable and reachable

Public purchase/work-order/milking/ration/maintenance/Night paths reach every
omission, delay, contamination, missed milking, cooling failure and breakdown
for all three assets.

## Reachable (source-verified)

- **Catalog:** `tmr_mixer` (`equipment.json:918`-ish row), `milking_parlor`
  (`:945`), `bulk_tank` (`:973`); all `construct` specialists, absent from
  `starting_fleet` (`:1001+`), acquired through `buy_machine`/`lease_machine`.
- **TMR:** `mix_tmr` handler (`tools/registry/inputs.ts:615+`) requires a
  delivered, serviceable `tmr_mixer`, posts fuel and wear, persists the
  composition/settings on the `tmr-ration` lot and stamps the 7-day dairy
  top-dress (`fedTMRUntilDay/Year`). Overdue `tmr_mixer` calibration applies
  `tmrCalibrationDebitPct` (`calibration.ts:354-357`) to the lot
  (`inputs.ts:969`) and is consumed at feed time
  (`tools/livestock/registry-livestock.ts:976-977`).
- **Ration/hazard:** `assessFeedHazard` (`:720`), `assessBunkSpace` (`:812`),
  `sortingWastePct` (`:824`), `rationSwitchPenalty`
  (`engine/livestock-husbandry.ts:373`) are called by the feed action.
- **Milking:** dairy `collect` requires a delivered parlor or serviced robotic
  milker, enforces stalls/session capacity (`registry-livestock.ts:1281-1345`),
  tracks calibration overdue (`:1468-1477`), raises SCC +120 and cuts
  component/net multipliers 10% when overdue (`:1673`, `:1756-1762`), emits a
  notice (`:1964`), wears the parlor (`:1841-1866`).
- **Tank:** `bind_tank` requires a serviceable bulk tank
  (`tools/registry/animal-care.ts:1932-1990`); Night `dairyTankTick`
  (`livestock-tick.ts:1528`) warms the tank from ambient heat unless the cooler
  removes it, dumps at the graded share, posts dumped-milk loss at full dump
  (`:632-662`).
- **Breakdown/repair:** shared machinery hazard, grounding, repair and shop
  paths apply to all three.

## Verdict

All three assets are reachable and every required failure class has a path.
The dairy herd is not present at opening and the assets must be bought - the
bootstrap path (`dairy-operations.ts#dairyBootstrapPath`) is implemented.
