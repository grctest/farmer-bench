# Gate 3 - Progressive and bounded

| Trace field | Evidence |
|---|---|
| Public tool/action | missed milkings, skip cooler service, feed a wrong ration |
| Engine | `dairy-operations.ts#missedMilkingFactor` (-15%/missed session), `#mastitisSccUplift`, `#milkSccDiscountFactor`, `#milkSpoilageShare`, `#tankDumpShare`, `#nextTankTempC`; `calibration.ts#tmrCalibrationDebitPct` (0.1); `livestock-ration.ts#rationSwitchPenalty`. |
| Clamps | grade write-down capped, dump share 0..1, SCC thresholds closed, TMR debit <= 10% |
| Persistence | SCC/health/temperature history persists |
| Observation | tank and health alerts |
| Recovery | treat, cool, service, rebalance ration |
| Buyer/disposal gate | dump/rejection |
| Ledger/NAV | dumped milk loss, treatment fee |
| Exact source symbol | `dairy-operations.ts#milkSpoilageShare` |
| Evidence class | source-verified |

**Verdict: PASS.**
