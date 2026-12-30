# Interaction with the dairy enterprise it serves

## Scope

Prove the parlor-to-milk loop exists: a timed milking through work order →
`dailyMilkKg` → per-cow `milkLbDay`/SCC/components → `dairyTankTick` → saleable
milk. Verify mastitis accrues at .004/day at 2× and .008/day at 3×, an affected
cow's SCC and components change, withdrawal/`saleBlocked` exclude her milk from
sale, and a parlor at condition 60 produces materially less saleable milk than
one at 90.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `manage_livestock action=collect`, `manage_livestock action=treat_mastitis`, `manage_livestock action=set_milking`, `sell_product` are provider-visible. `parlourCrew` detail is in observation. Evidence: source-verified. |
| Reachable | Pass | A dairy herd with a delivered parlor reaches collect; tank bound via `tankMachineId`. Evidence: source-verified. |
| Executed | Pass | The loop is real: collect draws `herd.productUnits`, mints one milk lot, persists per-cow state, and `dairyTankTick` runs every tick. `milkingsPerDay` (2|3) drives the `.004`/`.008` mastitis draw. Evidence: source-verified. |
| Effective | Partial | Mastitis `+= 1` and `scc = mastitisSccUplift(scc, 1)` (+300) change `deriveMilkComponents` (`fatPct`/`proteinPct` drop with mastitis and SCC drag) and `milkComponentPricing`. Withdrawal blocks via `saleGateForHerd` / `checkLivestockSaleAllowed`. Condition 60 gives `machineWorkRateFactor = 0.8667`, so ~13% less milk than condition 90. However per-cow `milkLbDay` is a flat herd average and the persisted `saleBlocked` boolean is never set true (withdrawal uses `withdrawalUntilYearIndex/Day`). Evidence: source-verified. |
| Observable & recoverable | Pass | `get_herd_status`/observation show SCC, mastitis, withdrawal cause and remaining ticks; `CALIBRATION_STATUS` and `tankDumpNotice` are emitted. Evidence: source-verified. |
| Settled & durable | Pass | Milk lot records fat/protein/SCC/grade/net multiplier; `sellLivestockProduct` re-applies `milkOutletBlock` (grade/SCC/temperature); `postLedgerEntry` settles once. Evidence: source-verified. |
| Repeatable | Pass (source) | Each tick accrues; multiple days/milkings reconcile. Evidence: source-verified. |

## Trace

Night: `livestock-tick.ts` → `mastitisRiskFromMissedMilking` and bedding
pressure → seeded draw `< (milkings === 3 ? 0.008 : 0.004)` → `mastitis + 1` /
`scc += 300` → `productUnitsPerHead` (dailyMilkKg × 2.20462 × missed × tank
dump × mastitis × parlor work rate / 4) → `updateLivestock` adds product units.

Day: `manage_livestock action=collect` → withdrawal/SCC/tank gates →
`milkAndBlock` → `deriveMilkComponents` + `milkComponentPricing` →
`milkCollectValueCents` → ledger → inventory lot → per-cow state → machine wear.

Sale: `sell_product` → `milkOutletBlock` → `milkSettlementValueCents`.

## Verdict

**Partially functional** (source-verified): the core parlor→milk loop and the
mastitis/SCC/withdrawal/condition coupling are real; per-cow milk allocation
and the persisted `saleBlocked` field are partial.

## Findings

- **MP-F07 (Medium)**: per-cow `milkLbDay`/SCC/components are a flat allocation,
  not per-cow `dailyMilkKg`.
- **MP-F15 (Low)**: the per-cow `saleBlocked` field is declared but the engine
  never writes it true; the live exclusion is the withdrawal stamp +
  `saleGateForHerd`.
- **MP-F01/MP-F02**: winter conditions do not gate the loop.

