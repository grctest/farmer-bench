# Stage 6 - Reputation and standing

Evidence class: source-verified unless labelled otherwise. Runtime: not re-probed.

## What is wired

- `COUNTERPARTY` provides the standing keys; the lender is not one of them. Lending terms
  read `buyer-standing.ts#getBuyerStanding` / `counterpartyReputationMultipliers` and
  `credit.ts#lenderStandingTermFactor` from persisted reputation.
- `reputationPriceMultiplier`, `reputationTermsMultiplier`,
  `reputationServiceFeeMultiplier` feed buyer standing (price, terms, service fees). The
  collateral advance and the lien decision do **not** consult standing: a low-standing agent
  is not refused a pledge or release, which is appropriate for lender consent (not a
  market negotiation).
- Covenant default records a loan default through `recordLoanDefaultConsequences`
  (`checkLenderCovenants` default branch), which applies the default reputation hit and
  failure path. A seller's forward shortfall and a buyer's deferred-pay default also call
  `recordDefaultReputation` (see the forward audit).
- `restoreDefaultReputation` restores a priced hit on a granted appeal.

## Gaps

- There is no dedicated `lender` counterparty constant in `COUNTERPARTY`; `LENDER_REPUTATION_KEY
  = 'lender'` exists separately and is created on first write. This is deliberate, but it
  means `get_reputation('lender')` is not part of the seeded graph.
- The covenant waiver fee and the spread step-up do not consult standing; a low-standing farm
  pays the same fee. Not a defect for a lender rule.

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| Lending terms read persisted standing | `credit.ts#lenderStandingTermFactor`; `buyer-standing.ts` | source-verified |
| Default is remembered on covenant default | `checkLenderCovenants` -> `recordLoanDefaultConsequences` | source-verified |
| Lien decision does not depend on standing | `lender.ts#lienSaleDecision` | source-verified |

## Verdict

Fully functional for standing: terms derive from persisted reputation and a default is remembered.
