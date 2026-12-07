# Stage 5 - Withdrawal and sale gates

Does copper withdrawal persist in ticks/days and block every live-animal and product outlet through the authoritative sale gate, with correct herd-level vs cohort/individual codes and an observable release path?

## Evidence matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | gate codes `WITHDRAWAL_ACTIVE`, `COHORT_MIXED_WITHDRAWAL`, `WITHDRAWAL_BLOCKED` |
| Reachable | Pass | treatment records on herd/individuals |
| Executed | Pass | `saleGateForHerd(herd, treatments, currentTick, animalIds)` |
| Effective | Pass | `withdrawalTicksRemaining` = max(0, start+withdrawal-tick) |
| Observable/recoverable | Pass | remaining ticks + blocking treatment id |
| Settled/durable | Pass | ticks decrement, release when elapsed |
| Repeatable | Pass | next dose re-blocks |

## Trace

- **Tool/schema:** all live/product outlets.
- **Registration/availability:** `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` (`:405`).
- **Handler:** withdrawal branch `:582-600`; product lots `livestockLotWithdrawalBlock` (`:233-267`).
- **Engine mutation:** none on rejection.
- **Scheduler/Night caller:** tick clock advances.
- **Persisted state/invariants:** treatment records (`withdrawalTicks`), individual stamps.
- **Observation/alert:** `observe-alerts.ts` `WITHDRAWAL_ACTIVE`.
- **Ledger/NAV:** none on rejection.
- **Source symbols:** `src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining`, `#checkLivestockSaleAllowed`; `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd` (`:1703`, `:739-768`, `:1885-1915`); `livestock-sale-gate.ts:582-600`.
- **Evidence class:** source-verified.

## Assessment

Functional. Withdrawal is the single authority across outlets; herd-level and cohort/individual codes distinguish all-dosed versus mixed scope; rejection is non-destructive and reports remaining ticks and the blocking treatment.
