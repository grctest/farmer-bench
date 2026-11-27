# Co-op and price-hedging farmer — agent readiness v6

One overall verdict: **Partially functional**.

Co-op equity/capital-call/patronage, forward contracts, options/futures, negotiation, reputation and all five sale paths are wired to live Night callers and engine-derived prices. Two current economics defects remain: `roll_forward_contract` and `cancel_forward_contract` accept caller-supplied fees that drive ledger cash, and the negotiation sale quantity can fall back to a caller value. No runtime success is claimed.

## Technical support

**Partially functional.** All named tools have single registry entries and reach engine handlers. `settleDueCoopCapitalCalls`, `writeDownCoopFailure`, `patronageNight`, `settleDueForwardContracts`, `settleOptionPosition`, `futuresSettlementEntries` and `advanceFinancialLifecycles` all have live Night callers in current source. Prior caller-forged negotiation finding is remediated.

## Economic result

**Not verifiable, with caller-controlled fee leak.** Forward pricing is catalog-derived and option marks are engine-derived, but cancellation/roll fees are caller-supplied with no catalog authority, so a caller can avoid the published cost. No fixed-seed run was executed; reference baseline is unprofitable on seeds 1-3 (committed-artifact).

## Scope

Marketing institutions and price-risk management only; production depth limited to producing a sellable lot. Household and succession tools out of scope.

## Audit frame and evidence labels

seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` (default per root README) · opening scenario default (not probed) · horizon 365 days. Labels used: **source-verified** / **committed-artifact** / **historical**; no claim is **runtime-probed**.

## Severity counts

Critical 0, High 0, Medium 2, Low 1.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 Co-op | [stage-2-coop.md](stage-2-coop.md) | Fully functional |
| 3 Forward contracts | [stage-3-forward-contracts.md](stage-3-forward-contracts.md) | Partially functional |
| 4 Options and futures | [stage-4-options-and-futures.md](stage-4-options-and-futures.md) | Fully functional |
| 5 Negotiation and sale | [stage-5-negotiation-and-sale.md](stage-5-negotiation-and-sale.md) | Partially functional |
| 6 Reputation and collections | [stage-6-reputation-and-collections.md](stage-6-reputation-and-collections.md) | Fully functional |
| 7 Profit and repeatability | [stage-7-profit-and-repeatability.md](stage-7-profit-and-repeatability.md) | Partially functional |

## Top open issues

- **F21-01 (Medium):** `roll_forward_contract` reads `feeCentsPerUnit` from caller input and passes it into `contractRollOutcome`; the description promises the engine delivery-day quote and a carry fee, but no catalog/carry-fee authority bounds the caller value, so a caller can roll without the published cost.
- **F21-02 (Medium):** `cancel_forward_contract` likewise accepts caller `cancelFeeCents` and feeds `contractCancelOutcome`, which converts it directly into a cash debit; no published cancellation-fee catalog value is consulted.
- **F21-03 (Low):** `settle_negotiated_sale` uses `acceptedOffer.quantity` when present but otherwise falls back to `numberArg(input, "quantity", lot.quantity)`, leaving a caller-controlled quantity on the accepted-price sale (bounded by the lot).

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
