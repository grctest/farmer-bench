# Stage 6 - Reputation and standing

Evidence class: source-verified unless labelled otherwise. Runtime: not re-probed.

## What is wired

- `COUNTERPARTY` (`src/farmbench/engine/reputation.ts`) lists elevator, elevator staff,
  processor, landlord, vet, agronomist, crop consultant, nutritionist, contractor, beekeeper,
  workers, regulator, coop, coop contract and input supplier. There is **no broker or
  exchange counterparty**.
- `futuresMaintenanceFloorCents` reads `getReputationScore(state, COUNTERPARTY.processor)` and
  applies `standingFactor = 1 + (50 - score)/500` to the 6% floor. So a lower standing with
  the **meat processor** widens the futures maintenance floor. The value is persisted, never a
  caller label, and the direction is conservative (worse standing cannot defer a call).
- `reputationPriceMultiplier`, `reputationTermsMultiplier` and
  `reputationServiceFeeMultiplier` exist in the reputation authority and are consumed by
  other outlets (options premium via `standingPriceFactor`, lending terms via
  `lenderStandingTermFactor`, buyer standing via `buyer-standing.ts`). The futures open price
  does not apply a reputation multiplier: `buy_futures` prices from `futuresQuoteCents` only.
- `recordDefaultReputation` is called from credit and marketing-contract defaults
  (`src/farmbench/engine/credit.ts`, `marketing-contracts.ts`). **No futures path calls it.**

## Consequences

- A margin call floor that depends on processor standing is semantically mismatched: the
  agent's meat-processor relationship changes its futures margin terms, while its exchange
  broker has no standing record at all. It is still state-derived, so it is not a
  caller-forged economics defect; it is a wrong-authority finding (FUT-07, Medium).
- A forced liquidation that books an accounts-payable shortfall is never remembered as a
  default. The position disappears, the payable remains, and standing is unchanged. A default
  is therefore not remembered for this instrument (FUT-07).
- There is no reputation reward for a settled profitable futures trade either. This is a
  completeness gap rather than a broken gate.

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| Floor uses processor standing | `market-system.ts#futuresMaintenanceFloorCents` | source-verified |
| No broker counterparty | `reputation.ts#COUNTERPARTY` | source-verified |
| No futures default records reputation | no `recordDefaultReputation` call on futures paths | source-verified |
| Multipliers used elsewhere | `options.ts#standingPriceFactor`, `credit.ts#lenderStandingTermFactor` | source-verified |

## Verdict

Partially functional: terms move from persisted standing, but the standing authority is
the wrong counterparty and a futures default is not remembered.
