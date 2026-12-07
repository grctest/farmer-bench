# Stage 5 — Residue holds

Does a residue hold actually force processing to pause before a lot can be sold?

Verdict: **Functional.** Evidence class: source-verified.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Tool/schema | Exposed | `manage_bees treat` sets withdrawal; `clear_honey_residue` clears a residue violation. |
| Registration/availability | Reachable | `registry-livestock-bees-actions.ts:565-830`; `registry-apiary-harvest.ts:43-56`. |
| Handler | Live | Harvest gate `registry-apiary-harvest.ts:43-116`. |
| Engine mutation | Live | `honeyWithdrawalUntilTick` set (`registry-livestock-bees-actions.ts:670-741`); residue flag set (`:731-732`). |
| Scheduler/Night caller | Live | Withdrawal clock ticks with `state.clock.ticks`. |
| Persisted state/invariants | Live | Invariant `src/farmbench/engine/state/invariants-livestock.ts:389-393`. |
| Observation/alert | Live | `withdrawalActive` (`observe-views.ts:2752-2754`); `enablingTool` on refusal (`registry-apiary-harvest.ts:54-56`). |
| Ledger/NAV | Live | Held lots carry `honeyLotHoldUntilTick` (`registry-apiary-harvest.ts:288`). |

## Per-stage trace

- Treatment sets `honeyWithdrawalUntilTick = ticks + (treatmentDays + post_treatment_withdrawal_days) * 4` (`registry-livestock-bees-actions.ts:670-672`).
- Harvest refuses when any harvestable colony is inside withdrawal (`registry-apiary-harvest.ts:101-116`) or when a residue violation is active (`:43-56`), naming the enabling tool.
- Lots minted during the tail carry a hold until the withdrawal clears (`:288`).
- Sale uses the buyer-channel gate and lot withdrawal gates (`src/farmbench/tools/livestock/registry-livestock-sales.ts:676-706`, `:1004`; `src/farmbench/engine/food-safety.ts:935-994`).

## Notes

- The hold is enforced at both harvest and sale; the `clear_honey_residue` path clears only after a verified re-sample or disposal (`src/farmbench/engine/food-safety.ts:986-994`). No gap found.
