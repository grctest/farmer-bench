# Stage 6 — Cash interplay

## Stage verdict: Partially functional

Prepaid inputs, the payable wall and operating-line interest are visible, but bulk inputs are always prepaid and excluded from payables, and no inventory carrying cost exists.

## Scope

Trace prepaid inputs, payable-wall visibility, operating-line interest and any actual inventory carrying cost; distinguish modeled credit cost from narrative.

## Evidence chain

| Gate | Finding | Evidence |
|---|---|---|
| Registry entry + phase | `get_upcoming_obligations` finance group, `project_cash_flow`, `get_input_market` | source-verified |
| Provider schema/fallback/aliases | read-only horizon argument | source-verified |
| Dispatcher validation | read-only at night | source-verified |
| Handler | `upcomingObligationItems(state, horizonDays)` aggregates scheduled payables, loans, premiums, rent, wages, property tax (obligations-night.ts:55-115) | source-verified |
| Engine | `PAYABLE_SCHEDULED_KINDS = {contractor_booking, lease_payment, coop_capital_call}` excludes `input_delivery` (obligations-night.ts:46-50, 105) | source-verified |
| Credit | `accrueInterest`, `creditDecision`, `creditRatePct` (finance.ts, credit.ts) model debt cost only | source-verified |
| Night caller | `lendingNight` interest accrual; no inventory carrying pass in `createFinanceSystem` | source-verified |
| Persisted state/invariants | cash/ledger agreement via `assertStateInvariants` | source-verified |
| Observation | payable wall in `Observation.cashFlow`; high-severity finance alert when payables exceed cash | source-verified |
| Ledger/NAV/scoring | prepaid cash debit; `FORCED_LIQUIDATION_HAIRCUTS` is the only stock-value haircut | source-verified |

## Positive path

An agent sees a 14-day payable/cash runway, borrows an operating line if needed, and pays interest through the Night lending pass.

## Negative/guard path

Bankruptcy gate closes the loop when payables exceed cash; no carrying charge accrues on held fertilizer or diesel inventory.

## Findings

- **IB-02 (High):** no inventory carrying cost exists in any Night finance pass; holding bulk stock is free except for terminal haircuts. Fix: add a bounded per-lot-per-day carry charge registered in `src/farmbench/engine/finance-system.ts#createFinanceSystem` with a new hash-ordered slot and golden review.
- **IB-05 (Medium):** `input_delivery` items are excluded from `PAYABLE_SCHEDULED_KINDS`; fix by adding optional post-delivery terms to `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems` or documenting that all bulk inputs are prepaid in `lat.md/machinery-labor.md#Inputs and upkeep`.

Source label: source-verified throughout. No runtime probe was run.
