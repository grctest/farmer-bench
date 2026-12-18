# Stage 6 - Sale

Question: does a condemned lot actually block sale, and does clean honey settle
to cash? Source-verified; no runtime probe was run.

## What works

- The apiary sale gate is `apiarySaleBlocked`
  (`src/farmbench/engine/food-safety.ts` 1024-1039): it blocks `honey_extracted`
  when any persisted residue flag is set (`honeyResidueViolationActive`,
  1010-1017) or any colony's withdrawal clock is still active
  (`honeyLotHoldUntilTick` + `lotHoldActive`, 506-522, 1030-1038).
- Every honey outlet consults it: `honeyTradeBlocked`
  (`src/farmbench/tools/livestock/registry-apiary-harvest.ts` 36-59) for
  `manage_bees sell/trade` (`apiary.ts` 28-37), spot sale
  (`src/farmbench/tools/registry/markets.ts` 986-1000), market channels
  (`market-channels.ts` 964-976) and community donation/trade
  (`src/farmbench/engine/community.ts` 384).
- Harvest stamps the lot hold from the hive withdrawal clock
  (`registry-apiary-harvest.ts` 290-296, 386-388) and the lot is also checked by
  the generic consumption gate (`food-safety.ts#lotGradeHoldQuarantineBlock`
  590-604; `markets-tool-sell-spot.ts` 428-447). Clean honey is priced by grade
  multiplier and settles through the ledger
  (`registry-apiary-harvest.ts` 358-372, 373-404).
- The previous High H1 is resolved: `apiarySaleBlocked` no longer reads a
  phantom apiary-level hold; `HoneyWithdrawalState` (481-488) declares only the
  withdrawal tick and residue flags, and the sale gate agrees with them.
- The withdrawal countdown is now visible: `get_bee_treatment_guard` returns
  `withdrawalUntilTick`-derived state (`src/farmbench/tools/livestock/bees.ts`
  56-82), observation has `holdCountdown` (`observe.ts` 1720-1727,
  `observe-alerts.ts` 2735-2770), and the harvest refusal names days remaining
  (`registry-apiary-harvest.ts` 106-123).

## Gaps for an agent

- The apiary-wide block and the per-lot hold are different facts: a lot can show
  no hold while the sale gate refuses, or carry a hold after the apiary block
  clears. Settlement is safe (the union of gates applies), but the evidence is
  inconsistent (Low, L8).
- The withdrawal observation alert has no enabling tool (`bees.ts` 937-943)
  (Low, L6).
- The sale refusal's enabling hint for a withdrawal says
  `manage_bees action:harvest` (`registry-apiary-harvest.ts` 56,
  `markets.ts` 997), which is not the recovery action for a held lot.

## Verdict

**Functional**: condemned/held honey is refused at every outlet and clean honey
settles to cash. The prior phantom-hold High is gone; the remaining issue is
readout consistency between the lot and apiary views.
