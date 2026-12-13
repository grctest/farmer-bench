# 27 - Buyer-reputation farmer

Lens: counterparty scores move effective price and terms, defaults blacklist buyers.

**Verdict: works with gaps.** Reputation is real persisted state, it multiplies sale prices and contract terms, and a listed buyer is blocked from the elevator and forward settlement. The gaps: the buyer-side default cascade is unreachable, its reputation hit lands on the farm rather than the buyer, the appeal is always granted despite a seeded review draw, and one named helper is dead.

## Method

Source-only audit. No runtime probe, no dispatcher run, no full test/check chain (batch rules). Claims are file/symbol traces; runtime behaviour is "not re-probed". Docs read: `lat.md/community-welfare.md#Counterparty reputation`, `lat.md/marketing-channels.md`, `lat.md/compliance-trade.md`, `README.md`.

## Documents

| # | Stage | Document |
|---|-------|----------|
| 1 | Orientation | [01-orientation.md](01-orientation.md) |
| 2 | Reputation state | [02-reputation-state.md](02-reputation-state.md) |
| 3 | Price effect | [03-price-effect.md](03-price-effect.md) |
| 4 | Terms effect | [04-terms-effect.md](04-terms-effect.md) |
| 5 | Default recording | [05-default-recording.md](05-default-recording.md) |
| 6 | Contract settlement | [06-contract-settlement.md](06-contract-settlement.md) |
| 7 | Blacklist | [07-blacklist.md](07-blacklist.md) |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) |

Findings: [findings-and-fixes.md](findings-and-fixes.md). Method: [verification.md](verification.md).

## Scorecard

| Stage | Exposed | Reachable | Functional |
|-------|---------|-----------|------------|
| 1 Orientation | yes (`get_reputation`, `get_market_standing`, observation) | yes | yes |
| 2 Reputation state | yes | yes | yes - persisted and writable |
| 3 Price effect | yes | yes | yes - via buyer standing at spot/forward |
| 4 Terms effect | yes | yes | yes - shortfall, elevator, vet, credit |
| 5 Default recording | yes | seller default yes; buyer default no | durable when reached |
| 6 Contract settlement | yes | yes | buyer default branch unreachable |
| 7 Blacklist | yes | yes | list blocks elevator/forward; band has no appeal |
| 8 Settlement/evidence | partial | yes | multipliers reach cash; no standing P&L |

## Severity summary

- High: 0
- Medium: 4
- Low: 3

See [findings-and-fixes.md](findings-and-fixes.md).
