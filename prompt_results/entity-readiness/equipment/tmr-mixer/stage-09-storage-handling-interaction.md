# Stage 09 — Interaction with the dairy enterprise — TMR mixer wagon

**Stage verdict: Fully functional (source-verified).** Ration loop reaches milk; a record-only step is not the implementation.

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| Complete hay/silage/grain/mineral ration consumed at mix | `inputs.ts#mixTmr` components | source-verified |
| `dailyMilkKg` / `dairyTankTick` write persisted milk | `dairy-operations.ts#dailyMilkKg`, `#dairyTankTick` | source-verified |
| Ration-setting debit (0.1) lowers mixed-lot output | `calibration.ts#tmrCalibrationDebitPct:352`; `inputs.ts:1031-1045` | source-verified |
| Withdrawal / `saleBlocked` gates treated-cow milk | `livestock/saleGateForHerd`; `dairyTankTick` | source-verified |

## Complete trace
- **Public tool/action:** `mix_tmr`, dairy collect/sell tools.
- **Registration/availability:** feed lots and herd required; gates on component availability.
- **Handler:** mix draws components, persists ration/lot state with calibration debit.
- **Engine mutation:** `dailyMilkKg` consumes persisted lactation/health; `dairyTankTick` writes saleable milk.
- **Scheduler/Night:** milk settlement at tick.
- **Persisted state/invariants:** feed lot and milk state persist; no failed mix becomes milk.
- **Observation/alert:** `CALIBRATION_STATUS` notice; ration/withdrawal observable.
- **Ledger/NAV:** milk receipts from persisted lots.
- **Evidence class:** source-verified; no runtime season probe.
