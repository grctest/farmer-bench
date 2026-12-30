# 6. Cash interplay

**Verdict: Partially functional.** Prepaid settlement, cash-on-delivery gating, the payable wall, and operating-line interest are real and source-derived; a nightly inventory-carry debit exists but only while a supply shock is active (IB-02 resolved). The prepaid in-transit balance is not shown on the payable wall or observation (IB-F05).

## Scope

Trace prepaid inputs, payable-wall visibility, operating-line interest, and any actual inventory carrying cost; distinguish modeled credit cost from narrative.

## Evidence matrix

| Gate | Requirement | Public surface | Handler / engine | Result | Evidence |
|---|---|---|---|---|---|
| Exposed | Prepaid input posting | `order_input.costCents` | `postLedgerEntry` debit `prepaid_expenses` / credit `cash` in `placeInputOrder` | **Pass** | `source-verified` |
| Reachable | Cash check | `INSUFFICIENT_FUNDS` with `requiredCents`, `availableCents` | `placeInputOrder` compares `state.finance.cashCents` | **Pass** | `source-verified` |
| Executed | No implicit draw on order | `INSUFFICIENT_FUNDS` | `placeInputOrder` refuses before posting | **Pass** | `source-verified` |
| Executed | COD gate | `COD_REQUIRED` | `supplierRequiresCashOnDelivery` (C/D rating + supplier policy) | **Pass** | `source-verified` |
| Observable | Payable wall | `get_upcoming_obligations` from `upcomingObligationItems` | includes payroll, `PAYABLE_SCHEDULED_KINDS` (`contractor_booking`, `lease_payment`, `coop_capital_call`, crop share), obligations, term loans, insurance/leases | **Partial (IB-F05)** | `source-verified`: `input_delivery` absent from the set |
| Observable | In-transit gross | `get_input_market.inputOrdersInTransitCents`, `scheduledInputOrders` | `inputOrdersInTransitCents` | **Pass** | `source-verified` |
| Effective | Operating-line interest | `get_credit_status` (`lineRateBps`) | `finance/lending-night.ts#operatingLineRateBps` (prime + spread × standing, banded) → `accrueInterest` nightly on `debtCents` | **Pass** | `source-verified` |
| Effective | Credit decisions | `borrow_operating_line` etc. | `credit.ts#creditDecision` + `creditRatePct` | **Pass** | `source-verified` |
| Effective | Inventory carrying cost | none surfaced to the agent; posted silently | `finance-system.ts#inventoryCarryChargeNight`: `round(value × 0.0001)`, cap 100,000 c/night, only when `supplyShocks.records` has an active record | **Pass (shock-gated only)** | `source-verified` |
| Settled | Ledger/NAV | `prepaidExpenses` in `computeDetailedNav` at par | `scoring.ts#computeDetailedNav` (prepaid haircut = 1) | **Pass** | `source-verified`: bulk-buying cash parks in prepaid and does not reduce NAV |
| Settled | Inventory NAV | inventory at holding/forced haircuts | `scoring.ts#computeDetailedNav` (`prepaid: 1`, `inventory: 0.85` forced) | **Pass** | `source-verified` |

## End-to-end trace

| Step | Public surface | Handler | Engine mutation | Night caller | Persisted state | Observation | Ledger/NAV | Symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Prepay | `order_input` | `placeInputOrder` | debits prepaid, credits cash | — | `scheduled`, `ledger`, `finance.cashCents` | `costCents` | prepaid asset at par | `input-market.ts#placeInputOrder` | source-verified |
| Deliver | morning tick | `deliverDueInputOrders` | debits inventory, credits prepaid | `market-system.ts` | `inventory[]` | `get_input_market.onHand` | inventory asset | `input-market.ts#deliverDueInputOrders` | source-verified |
| Borrow | `borrow_operating_line` | finance handler | increases `finance.debtCents`, cash | — | ledger | `get_credit_status` | cash debit / debt liability | `engine/finance.ts#borrowOperatingLine` | source-verified |
| Accrue | nightly | `interestAccrualNight` | `accrueInterest` posts `interest`/`accrued_interest`, adds to debt | `createFinanceSystem` | `finance.debtCents` | `get_credit_status.lineRateBps` | increases debt (NAV liability) | `finance.ts#accrueInterest`; `lending-night.ts#operatingLineRateBps` | source-verified |
| Carry | nightly (active shock only) | `inventoryCarryChargeNight` | debits `storage`, credits `cash` | `createFinanceSystem` | ledger, cash | not surfaced | small NAV reduction | `finance-system.ts#inventoryCarryChargeNight` | source-verified |
| Payable view | `get_upcoming_obligations` | `upcomingObligationItems` | none | — | reads `scheduled`, `obligations`, loans | items + total | — | `finance/obligations-night.ts#upcomingObligationItems` | source-verified |

## Modeled vs narrative (explicit)

- **Modeled:** operating-line interest (nightly, `operatingLineRateBps`), COD gate, prepaid-to-inventory transfer, and the shock-gated inventory carry charge (`INVENTORY_CARRY_RATE_PER_DAY = 0.0001`, cap 100,000 c/night).
- **Narrative only:** there is no general (non-shock) storage/carrying cost on fertilizer, chemical, or diesel inventory; holding a year of fertilizer through summer costs no cash besides the shock-gated 1 bp/day.

## Findings in this stage

- **IB-F05 (Medium)** — `input_delivery` is absent from `PAYABLE_SCHEDULED_KINDS`. Because inputs are prepaid, this is not a cash-payable omission, but the payable wall and observation cash projection give no visibility of the pre-paid in-transit balance (which is only available through `get_input_market`).

## What was not verified

- No fixed-seed dispatcher probe was run. The actual seed-1 operating-line rate, debt path, and carry amounts were not observed.
