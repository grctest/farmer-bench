# Stage 4 — Single standing accessor

Tactic: find a second standing authority that could be read to bypass the
canonical one.

## Evidence matrix

| Accessor | Role | File |
|---|---|---|
| `getBuyerStanding` | canonical sale-counterparty accessor (spot, direct, elevator, forward, auction, custom-hire, co-op, finished goods) | `buyer-standing.ts:100` |
| `buyerStandingKey` | folds catalog contact into `COUNTERPARTY.elevator` | `buyer-standing.ts:32` |
| `reputationPriceMultiplier` | pure score→multiplier, neutral 50 = 1.0 | `reputation.ts:109-112` |
| `regulatorComplianceFactor` | applies `REGULATOR_COMPLIANCE_WEIGHT` 0.25 | `buyer-standing.ts:82-91` |
| `buyerStanding` (apiary) | apiary-contract standing derivation | `apiary-quality.ts:497` |

- **Evidence class:** source-verified.

## Per-gate trace

- The apiary `buyerStanding` is scoped to honey/apiary contracts and is fed by
  `derivedApiaryBuyerStanding` (`specialty-contracts.ts:142-174`); it does not
  shadow the crop/livestock counterparty authority.
- `reputationPriceMultiplier` is a pure function of a score read from state; no
  caller can pass a score into it on a sale path.
- Regulator compliance enters with neutral weight 0.25, so a neutral score is
  exactly 1 and golden state cannot drift.

## Conclusion

One accessor per domain, neutral-weighted compliance. Fully functional; no finding.
