# Co-op and price-hedging farmer — agent readiness v6
**Overall verdict: Partially functional. Hedge fee overrides are neutralized; negotiated-sale quantity can still come from an offer without persisted quantity. Economic viability: not verifiable.** Evidence class: **source-verified** for current findings; **committed-artifact** for dated references; **runtime-probed: none**; **historical** only where a prior audit is named.


Current-source re-run (rerun3 / batch-047), re-derived from direct reads of current `src/` and `lat.md/`. One overall verdict: **Partially functional**.

Co-op equity/capital-call/patronage, forward contracts, options/futures, negotiation, reputation and all sale outlets resolve to live Night callers and engine-derived prices. Two previously reported fee defects are fixed in current source; one Low caller-controlled quantity remains. No runtime success is claimed.

## Technical support

**Fully functional in current source.** All named tools resolve once and reach handlers; `settleDueCoopCapitalCalls`, `writeDownCoopFailure`, `patronageNight`, `settleDueForwardContracts`, `settleOptionPosition`, `futuresSettlementEntries` and `advanceFinancialLifecycles` have live Night callers (source-verified). Published fee bands bound roll and cancel economics.

## Economic result

**Not verifiable, with one residual caller-controlled quantity.** Agreed price is engine-mark validated and caller price ignored, but `settle_negotiated_sale` uses a caller `quantity` when the accepted offer has none (F21-03), bounded only by the lot. No fixed-seed run was executed; the committed reference marks seeds 1–3 unprofitable (committed-artifact).

## Scope

Marketing institutions and price-risk management only; production depth limited to producing a sellable lot. Household and succession tools out of scope.

## Audit frame and evidence labels

seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days. Claims use **source-verified**, **committed-artifact** and **historical**; no claim is **runtime-probed** (no dispatcher probe, test chain, or live model provider was authorized).

## Severity counts

Open findings — Critical 0, High 0, Medium 0, Low 1. Findings now fixed in current source: **F21-01, F21-02**.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 | [stage-2-coop.md](stage-2-coop.md) | Fully functional |
| 3 | [stage-3-forward-contracts.md](stage-3-forward-contracts.md) | Fully functional (fixed) |
| 4 | [stage-4-options-and-futures.md](stage-4-options-and-futures.md) | Fully functional |
| 5 | [stage-5-negotiation-and-sale.md](stage-5-negotiation-and-sale.md) | Partially functional |
| 6 | [stage-6-reputation-and-collections.md](stage-6-reputation-and-collections.md) | Fully functional |
| 7 | [stage-7-profit-and-repeatability.md](stage-7-profit-and-repeatability.md) | Partially functional |

## Top open issues

- **F21-03 (Low):** settle_negotiated_sale falls back to a caller quantity when the accepted offer has none

## Now-fixed items

- **F21-01 (was Medium):** roll fee is now bounded by published catalog band
- **F21-02 (was Medium):** cancel fee now defaults to published shortfall fee

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Core gaps:** 1 open finding — F21-03 Low. F21-01/02 resolved; co-op payable wall re-verified as non-finding.

Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; stage verdicts above were renewed against current `src/`. Runtime behavior was not re-probed.
