# Verification — dairy cow and milk

## Fixed evidence setup

Seed `1` (repeats `2`/`3` not re-probed), ruleset `standard`, opening scenario "standard
diversified farm", observability `full`, detail `herd`, perturbation `baseline`,
difficulty `standard`, stance `pragmatist`, horizon 365 days (730 carry-over).

## Verified from source

- Catalog: `dairy_cow` 22 kg feed / 80 L water / 25 product units per head,
  283 d gestation / 305 d lactation / 60 d dry (`catalog/data/animals/animals.json:114-131`);
  cap 40 (`livestock-constants.ts:56-65`); freestall facilities
  (`animals.json:206-229`).
- Opening livestock only `H-001` layer: `scenario.ts:228-242`.
- Milking/lactation: `lactationCurveFraction` (`dairy-operations.ts:141`),
  `dailyMilkKg` (`:152`), `missedMilkingFactor` (`:167`), `shouldDryOff` (`:1000`),
  `dryOffEconomics` (`:1305`), `rebreedingStatus` (`:1266`).
- SCC/grade: `mastitisSccUplift` (`:851`), `MILK_SCC_THRESHOLDS` (`:1029`),
  `milkSccDiscountFactor` (`:1036`), `deriveMilkComponents` (`:1047`), `milkGrade`
  (`:614`), `milkSettlementMultiplier` (`:1089`).
- Cold chain/tank: `TANK_TEMP_SAFE_MAX_C` (`:185`), `TANK_TEMP_FULL_DUMP_C` (`:187`),
  `nextTankTempC` (`:205`), `headWeightedTankTempC` (`:352`), `bulkTankObservation`
  (`:372`), `bulkTankCoolerCapacityCPerTick` (`:462`), `coolerForHerdWithTank` (`:481`),
  `tankDumpShare` (`:499`), `dairyTankTick` (`:525`), `tankDumpNotice` (`:557`),
  `milkSpoilageShare` (`:579`), `COOLER_SERVICE_COST_CENTS` (`:294`).
- Hold/refusal: `dairyHpaiMilkHoldTicks` (`livestock-reportable.ts:159`),
  `applyDairyHpaiMilkHold` (`:164`), `milkHoldStatus` (`:176`), product gate
  `MILK_HOLD` (`registry-livestock-sales.ts:344-360`), `milkOutletBlock`
  (`dairy-operations.ts:768`), `lotConsumptionBlock` (`food-safety.ts:816`),
  `LotWithdrawalProbe` (`:131`).
- Settlement/score: `milkSettlementValueCents` (`dairy-operations.ts:1151`),
  `dumpedMilkLossCents` (`:1168`), `computeNav` (`scoring.ts:777`),
  `FORCED_LIQUIDATION_HAIRCUTS` (`:798`), `scoreFarmRun` (`:1028`).
- Tick dairy block: `livestock-tick.ts:997-1075`, persisted fields `:1766-1777`.

## Not verified

- End-to-end dispatch and 365/730-day terminal state (runtime not authorized).
- `perHeadDairyAuthority` line number: only confirmed via `lat.md/livestock.md:23`
  (committed-artifact), not read in source here.
- Milkhouse fire/spill consequences.

## Queries used

`rg` over `src/farmbench` for dairy, hold, tank, sale, welfare and health symbol groups;
direct reads of `dairy-operations.ts`, `livestock-tick.ts`, `livestock-reportable.ts`,
`livestock-sale-gate.ts`, `registry-livestock-sales.ts` and `food-safety.ts`.

## Evidence-class summary

| Class | Notes |
|---|---|
| source-verified | all file:line claims above |
| committed-artifact | `perHerdDairyAuthority`, `treat_mastitis`, CIP cleanup, removal path |
| runtime-probed | 0 |
| historical | prior-audit only (none present) |

## Non-re-probed statement

Runtime was not re-probed. Bounds are source-derived arithmetic; no dispatcher path is claimed to succeed at runtime.

## Enhancement pass

Re-verified in current source (source-verified):

- F-01: `finance/lifecycle-night.ts:51`; `enableDisposalCompounding` only at
  `livestock-husbandry.ts:54` (legacy/unread `:50-53`, always-on `:1667-1669`);
  `lat.md/livestock-systems.md:79`.
- F-02: `livestock-tick.ts:1020` decay expression and the calving reset at
  `:1013-1017`; `milkOutletBlock` (`dairy-operations.ts:768`),
  `milkSettlementMultiplier` (`:1089`), `mastitisSccUplift` (`:851`).
- `perHeadDairyAuthority` is now confirmed in source at `livestock-detail-tick.ts:124`
  (the earlier report had it only from `lat.md/livestock.md:23`).
- Milk hold cannot be shortened by a caller: `dairyHpaiMilkHoldTicks`
  (`livestock-reportable.ts:159-161`), `milkHoldStatus` (`:176-198`).
- Opening state layer-only `H-001` (`scenario.ts:228-242`); livestock forced haircut
  (`scoring.ts:803`).

Not re-verified: end-to-end dispatch and 365/730-day terminal state (runtime not
authorized, not re-probed); milkhouse fire/spill runtime consequences.

Queries used: `grep` over `src/farmbench` for `enableDisposalCompounding`,
`advanceDisposalCompounding`, `milkHold`, `perHeadDairyAuthority`, `mastitisSccUplift`,
`holdingTempC`; direct reads of `livestock-tick.ts`, `dairy-operations.ts`,
`livestock-reportable.ts`, `livestock-husbandry.ts`, `finance/lifecycle-night.ts`.

Evidence-class summary: source-verified - both findings and the stage re-checks;
committed-artifact - the `lat.md` contract F-01 compares against; runtime-probed - 0;
historical - 0.
