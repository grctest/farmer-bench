# Stage 5 - Shortfall

**Prompt question (section 3.5).** Does a missed or short delivery trigger a real shortfall charge or haircut through `contractSettlementCents`, rather than a notice-only warning?

**Verdict: mint defect.** A short delivery against a committed quantity does reduce cash, but the charge is recomputed per settlement call instead of tracked against the contract: it is charged again after the contract is already fulfilled, and it is never charged when the delivery is simply missed. `contractSettlementCents` itself has no shortfall input; the charge is a post-hoc subtraction from the payable.

**Probe commands** (fixed seed `1`):

```
bun prompt_results/agent-sales-readiness-v2/62-flower-specialty-contract-farmer/probes/flower-specialty-probe.ts G_shortfall_overcharge
bun prompt_results/agent-sales-readiness-v2/62-flower-specialty-contract-farmer/probes/flower-specialty-probe.ts K_late_settle
bun prompt_results/agent-sales-readiness-v2/62-flower-specialty-contract-farmer/probes/flower-specialty-probe.ts F_missed_slot
```

**Observed ledger deltas:** in `G_shortfall_overcharge` the first (full) delivery pays 66,800c with 0c shortfall; the second 10-bunch delivery against the already-fulfilled contract is docked **1,350c** (payable 5,330c). `K_late_settle` pays **+66,800c** with 0c shortfall 45 days after the slot. `F_missed_slot` books **0c** shortfall.

```
G_shortfall_overcharge {"committedQuantity":100,"firstShortfallCents":0,"secondShortfallCents":1350,"secondShortfallQuantity":90,"secondPayableCents":5330,"deliveredBeforeSecond":100}
K_late_settle {"cashDeltaCents":66800,"settle":"OK","settlementDay":50,"bookedDeliveryDay":5,"payableCents":66800,"shortfallPenaltyCents":0}
F_missed_slot {"cashDeltaCents":-86593,"contractStatus":"signed","specialtyScheduledItems":1,"deliveryMissNotices":0}
```

## Source symbols inspected

| Symbol | Where | Live caller chain |
|---|---|---|
| `specialtyShortfallCents` | `specialty-contracts.ts:1096-1113` | Sole caller `markets-specialty.ts:1394` (`settle_specialty_contract`). Reads `shortfallPenaltyCentsPerUnit` from the florist terms row (15c). |
| Shortfall computation | `markets-specialty.ts:1390-1397` | `shortfallUnits = contract?.committedQuantity === undefined ? 0 : max(0, committedQuantity - quantity)`; `shortfallPenaltyCents = specialtyShortfallCents(programmeId, shortfallUnits)`. |
| Shortfall deduction | `markets-specialty.ts:1398-1406` | `ipPayableCents = max(0, ipBaseCents - oversupplyDiscountCents - shortfallPenaltyCents)`. The remainder is not accrued to `accounts_payable` (contrast `ledger.ts#payOrAccrue`). |
| `contractSettlementCents` | `specialty-contracts.ts:202-216` | Called at `markets-specialty.ts:1343`; takes only `(quantity, price, discount)`, no shortfall. |
| Malting branch | `markets-specialty.ts:1410-1583` | Posts `maltingSettlementCents` without subtracting shortfall or oversupply (FB-22).
| Canola diversion branch | `markets-specialty.ts:1163-1212` | Posts `diversionCents` without subtracting shortfall or oversupply.
| Committed quantity | `markets-specialty.ts:440`, `:509-511` | Optional at signing (`numberArg(input, 'quantity', 0)`, recorded only when positive). |

## What works

- When a contract carries a committed quantity and this call delivers less, the shortfall is priced from the programme terms (not a caller rate) and is actually deducted from the cash posted: 90 units x 15c = 1,350c in `G_shortfall_overcharge`.
- A caller `discountCents` is clamped and echoed when clamped (`:1336-1342`); the florist branch forces it to zero (`:1332-1335`), so a caller cannot erase the shortfall with a discount.

## What is broken or missing

- **No shortfall on non-delivery.** The day-5 contract in `F_missed_slot` keeps `status: signed`, its scheduled item, and its premium right up to a later settlement; nothing charges the 15c/unit at expiry. The only shortfall caller is the settlement itself. See FB-02, FB-03.
- **Per-call, not cumulative.** `G_shortfall_overcharge` delivers 100 bunches (the entire commitment) and is then charged 1,350c for a second 10-bunch delivery because the formula only sees this call's quantity. A persisted delivered quantity would be 100, so the true shortfall is 0. See FB-03.
- **Over-penalises after fulfilment and under-penalises before it.** A single partial delivery of 10 with committed 100 is charged 1,350c, but the remaining 90 is never charged again if the agent stops - the penalty is a one-shot discount on one sale, not an obligation.
- **The charge is capped at the sale proceeds.** `max(0, ipBase - shortfall)` silently forgives the excess instead of accruing a payable, unlike `payOrAccrue` used elsewhere.
- **Not applied in every settlement branch.** The malting and canola-diversion branches post their own amounts without the shortfall or oversupply deduction (FB-22).
- **`contractSettlementCents` is not the shortfall authority.** The prompt's phrasing ("through `contractSettlementCents`") does not match the code: that helper settles quantity x price minus a clamped discount; the shortfall is applied later in the tool.

## How to fix

1. Persist `deliveredQuantity` and `shortfallChargedCents` on `SignedSpecialtyContract`; compute the remaining commitment from them, never from the current call alone.
2. Charge the shortfall once, at delivery close or contract expiry: a Night pass on `deliveryDay + grace` posts `specialtyShortfallCents(programmeId, remaining)` through `payOrAccrue` (cash first, remainder to `accounts_payable`) and stamps the contract.
3. Apply the same deduction in every settlement branch (malting, diversion, florist) or move it into `postSpecialtySettlement` so branches cannot diverge.
4. Add a probe assertion that a fulfilled contract's later delivery is charged 0c and an expired contract books the unpublished remainder.
