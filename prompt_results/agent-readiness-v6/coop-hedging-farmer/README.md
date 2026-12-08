# Co-op and price-hedging farmer audit

Fixed setup: **seed 42**, ruleset `realism_v1`, opening scenario **standard diversified farm**, horizon **365 days**.
Runtime behavior: **not re-probed** (source-only audit; no dispatcher probe authorized).

## Overall verdict

**Partially functional.**

Original verdict -> enhanced verdict: **Partially functional -> Partially functional.**

### Enhancement pass

Re-verified against current source: **3 confirmed, 0 corrected, 0 invalidated,
0 new**. The verdict and the finding set are unchanged.

- **Technical support:** co-op equity/capital calls, forward contracts, options/futures with margin calls, negotiation, reputation and their Night callers are present in source. Two settlement defects remain in the negotiated-sale path: the caller can override the negotiated subject lot, and the sale quantity can come from caller input when the accepted offer has no persisted quantity.
- **Economic viability:** not established. No fixed-seed 365-day run was executed; one seed or the reference opening does not prove this persona profitable.

## Stage index

| Stage | Document | Result |
| --- | --- | --- |
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | supported in source |
| 2 Co-op | [stage-2-coop.md](stage-2-coop.md) | supported in source |
| 3 Forward contracts | [stage-3-forward-contracts.md](stage-3-forward-contracts.md) | supported in source |
| 4 Options and futures | [stage-4-options-futures.md](stage-4-options-futures.md) | supported in source |
| 5 Negotiation and sale | [stage-5-negotiation-sale.md](stage-5-negotiation-sale.md) | defects C-01, C-02 |
| 6 Reputation and collections | [stage-6-reputation-collections.md](stage-6-reputation-collections.md) | supported in source |
| 7 Profit and repeatability | [stage-7-profit-repeatability.md](stage-7-profit-repeatability.md) | economic result not established |

## Findings summary

| Severity | Count | Ids |
| --- | --- | --- |
| Critical | 0 | - |
| High | 0 | - |
| Medium | 1 | C-01 |
| Low | 2 | C-02, C-03 |

Full detail: [findings-and-fixes.md](findings-and-fixes.md). Evidence and limits: [verification.md](verification.md).
