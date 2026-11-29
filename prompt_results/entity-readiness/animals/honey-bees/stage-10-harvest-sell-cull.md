# Stage 10 — When to harvest, sell and cull (honey bees, rerun3)

Verified current: every outlet applies grade/multiplier truth; withdrawal/health blocks honey sale; breach penalty real; 25000¢ hive value is acquisition capital, not repeated sale. Labour binding and rejection code remain (HB-01/HB-03). Verdict: mostly functional.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Grade/multiplier on all outlets | `apiary-quality.ts#honeyGradeFromHiveState`, `registry-livestock-sales.ts` | source-verified | pass |
| Withdrawal/health block | `bees.ts#honeyWithdrawalUntilTick`, `livestock-health.ts#withdrawalTicksRemaining` | source-verified | pass |
| Breach penalty | `apiary-booking-fee.ts#POLLINATION_BOOKING_FEE_SHARE=0.25` | source-verified | pass |
| Hive value asset at acquisition | `registry-livestock-bees.ts#establish` charges once | source-verified | pass |
| Labour/rejection | HB-01, HB-03 | source-verified | open |

## Full trace

- **Tool/action:** `manage_bees action:harvest`, `sell_product`, pollination settlement.
- **Handler:** grade/withdrawal from persisted state; no caller fee/grade override.
- **Ledger/NAV:** one posting per sale; invariants prevent double sale.

## Findings / now-fixed

- HB-01/HB-03 carried here. No money-mint from repeated hive sale.
