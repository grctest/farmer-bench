# Stage 6 - Reputation and standing

Evidence class: source-verified unless labelled otherwise. Runtime: not re-probed.

## What is wired

- `COUNTERPARTY` (`src/farmbench/engine/reputation.ts`) provides the well-known keys
  (elevator, processor, landlord, contractors, regulator, coop, input supplier, ...). Buyer
  standing is resolved per buyer id through `buyer-standing.ts#getBuyerStanding`, which
  blends counterparty reputation with delivery standing, scales regulator compliance by
  `REGULATOR_COMPLIANCE_WEIGHT = 0.25` and subtracts delivery-miss liability.
- `reputationPriceMultiplier` and `reputationTermsMultiplier` price the forward at delivery:
  `effectiveBasePrice * standing.priceMultiplier`, and the shortfall adder uses
  `(2 - standing.termsMultiplier)`.
- `recordDefaultReputation` is called on a **seller shortfall** (`marketing-contracts.ts`
  ~1403) and on the deferred-pay **buyer default** branch (~1018). A granted default appeal
  restores the recorded hit (`restoreDefaultReputation`, `APPEAL_REPUTATION_RESTORATION_POINTS
  = 30`).
- `recordBuyerSale` rewards a clean full delivery.

## Gaps

- The buyer-default branch that would remember a buyer default is unreachable because no
  producer writes `buyer_default:<contractId>` (FWD-05).
- The score-band blacklist (buyer standing low enough to be `blacklisted`) has no appeal
  path: `appeal_contract_default` only accepts listed buyers
  (`buyer-standing.ts#buyerStandingBlock`).
- `appeal_contract_default` computes a seeded `uniform(...)` draw and then ignores it,
  granting every eligible appeal; the draw is dead (FWD-09).

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| Standing prices delivery terms | `settleDueForwardContracts`; `buyer-standing.ts#getBuyerStanding` | source-verified |
| Default records reputation | `recordDefaultReputation` call sites | source-verified |
| Buyer-default branch unreachable | no writer of `buyer_default:` in `src/` | source-verified |
| Appeal draw is unused | `registry/market-channels.ts` `appeal_contract_default` (`granted = true`) | source-verified |

## Verdict

Partially functional: standing genuinely moves contract terms and a seller shortfall is
remembered, but the buyer side's default memory and appeal are not reachable.
