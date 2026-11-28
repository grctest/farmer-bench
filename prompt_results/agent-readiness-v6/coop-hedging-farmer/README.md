# Co-op and price-hedging farmer — agent readiness v6

Current-source re-audit (batch 064). One overall verdict: **Partially functional**.

Co-op equity/capital-call/patronage, forward contracts, options/futures, negotiation, reputation and all sale paths are wired to live Night callers and engine-derived prices. **Two previously reported fee defects are now fixed in current source**: `contractRollOutcome` and `contractCancelOutcome` default to published catalog fees and ignore out-of-band caller overrides. One Low finding remains: a negotiation sale can fall back to a caller-supplied quantity. No runtime success is claimed.

## Technical support

**Fully functional in current source.** All named tools resolve once and reach handlers; `settleDueCoopCapitalCalls`, `writeDownCoopFailure`, `patronageNight`, `settleDueForwardContracts`, `settleOptionPosition`, `futuresSettlementEntries` and `advanceFinancialLifecycles` have live callers. Published fee bands bound roll and cancel economics.

## Economic result

**Not verifiable, with one residual caller-controlled quantity.** The agreed price is engine-mark validated and caller price is ignored, but `settle_negotiated_sale` uses a caller `quantity` when the accepted offer has none (F21-03), bounded only by the lot. No fixed-seed run was executed; the committed reference marks seeds 1–3 unprofitable (**committed-artifact**).

## Scope

Marketing institutions and price-risk management only; production depth limited to producing a sellable lot. Household and succession tools out of scope.

## Audit frame and evidence labels

seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days. Claims use **source-verified**, **committed-artifact**, **historical**; no claim is **runtime-probed**.

## Severity counts

Critical 0, High 0, Medium 0, Low 1. Findings fixed since the prior audit: **2 (F21-01, F21-02)**.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 Co-op | [stage-2-coop.md](stage-2-coop.md) | Fully functional |
| 3 Forward contracts | [stage-3-forward-contracts.md](stage-3-forward-contracts.md) | Fully functional |
| 4 Options and futures | [stage-4-options-and-futures.md](stage-4-options-and-futures.md) | Fully functional |
| 5 Negotiation and sale | [stage-5-negotiation-and-sale.md](stage-5-negotiation-and-sale.md) | Partially functional |
| 6 Reputation and collections | [stage-6-reputation-and-collections.md](stage-6-reputation-and-collections.md) | Fully functional |
| 7 Profit and repeatability | [stage-7-profit-and-repeatability.md](stage-7-profit-and-repeatability.md) | Partially functional |

## Top open issues

- **F21-03 (Low):** `settle_negotiated_sale` falls back to `numberArg(input, 'quantity', lot.quantity)` when the accepted offer carries no quantity, leaving a caller-controlled sale size.

## Now-fixed items

- **F21-01 (was Medium):** roll fee is now bounded by `CONTRACT_FEE_BANDS.htaRoll` and defaults to `DEFAULT_CONTRACT_ROLL_FEE_CENTS_PER_BU`; out-of-band caller values are ignored.
- **F21-02 (was Medium):** cancel fee now defaults to `htaShortfallCancellationFeeCentsPerBu()` and caller values outside `CONTRACT_FEE_BANDS.htaShortfallCancellation` are ignored.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
