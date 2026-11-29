# Stage 09 — Interaction with the dairy enterprise — Milking parlor

**Stage verdict: Fully functional (source-verified).** Prior "milking record leaves cow/tank untouched" claim does not reproduce.

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| Timed milking → `dailyMilkKg`/milkLbDay/SCC/components → `dairyTankTick` → saleable milk | `dairy-operations.ts#dailyMilkKg`, `#dairyTankTick`; `registry-livestock.ts:1550-1567` | source-verified |
| Mastitis cadence .004/day at 2×, .008/day at 3× | `dairy-operations.ts` mastitis path | source-verified |
| Withdrawal / `saleBlocked` excludes treated cow's milk | `registry-livestock.ts:1296-1332`; `saleGateForHerd` | source-verified |
| Condition 60 vs 90 yields materially different saleable milk | `machineWorkRateFactor`/condition gate at collect | source-verified |

## Complete trace
- **Public tool/action:** milk collect, `sell`.
- **Registration/availability:** parlor + operator + tank gates.
- **Handler:** per-cow write only to `milkedCowIds`; `saleBlocked:false` written only to milked clean cows (`:1550-1567`), other cows unchanged.
- **Engine mutation:** SCC/components and `saleBlocked` from persisted treatment state; tank receives milk.
- **Scheduler/Night:** `dairyTankTick` settlement.
- **Persisted state/invariants:** per-cow/ herd/ tank state persist; no failed milking becomes saleable milk.
- **Observation/alert:** withdrawal/`saleBlocked` disclosures.
- **Ledger/NAV:** milk receipts from persisted lots.
- **Evidence class:** source-verified; `parlor-cow` resolved.
