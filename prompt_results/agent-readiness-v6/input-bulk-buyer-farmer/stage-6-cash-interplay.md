# Stage 6 — Cash interplay

Trace prepaid inputs, payable-wall visibility, operating-line interest, and any
actual inventory carrying cost; distinguish modeled credit cost from narrative.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `get_finance_status`/obligations tools |
| Reachable | Pass (source) | Night finance system always runs |
| Executed | Pass (source) | `inventoryCarryChargeNight` wired at `finance-system.ts:200` |
| Effective | Pass (source) | Carry posts a real `storage`/`cash` debit while shocks are active |
| Observable/recoverable | **Partial** | Prepaid in-transit cash is not on the payable wall |
| Settled/durable | Pass (source) | Bounded carry, integer cents |
| Repeatable/economical | Not re-probed | Net carry vs discount not measured |

## Trace

- **Tool/schema.** Obligations report (`upcomingObligationItems`,
  `finance/obligations-night.ts:62`).
- **Handler.** `inventoryCarryChargeNight` (`finance-system.ts:67`): only when a
  supply shock is active (71-74), `rate 0.0001/day`, capped at
  `100_000` cents/night (64-65, 86).
- **Engine mutation.** Ledger debit `storage`, credit `cash` (`finance-system.ts:88`).
- **Scheduler/Night caller.** `createFinanceSystem` calls it (200).
- **Persisted state/invariants.** Cash updated from ledger balance (105-112).
- **Observation/alert.** Expense appears in the ledger; no dedicated alert.
- **Ledger/NAV.** Real modeled carry cost (not narrative).
- **Source symbols.** `INVENTORY_CARRY_RATE_PER_DAY` (`finance-system.ts:64`),
  `INVENTORY_CARRY_MAX_CENTS_PER_NIGHT` (65), `inventoryCarryChargeNight` (67),
  `PAYABLE_SCHEDULED_KINDS` (`obligations-night.ts:52`).
- **Evidence class.** source-verified.

## Findings

- **IB-02 resolved.** The carry charge is wired into the finance system and is
  bounded. Do not re-report it as open.
- **IB-05 (Low, still open).** `PAYABLE_SCHEDULED_KINDS` (`obligations-night.ts:52`)
  lists `contractor_booking`, `lease_payment`, `coop_capital_call` and the crop
  share kind, but not `input_delivery`. Prepaid input orders are already paid, so
  excluding them from *payables* is arguably correct; however the wall then omits
  committed in-transit cash, which is only visible via
  `inputOrdersInTransitCents`. This is an observability gap, not a cash bug. Fix
  and regressions in [findings-and-fixes.md](findings-and-fixes.md#ib-05).
