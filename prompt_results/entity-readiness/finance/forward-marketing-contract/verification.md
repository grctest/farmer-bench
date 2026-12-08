# Forward marketing contract - verification

## Evidence setup

- Seed: **42**; Ruleset: **current**; Opening scenario: **standard diversified farm**; Horizon: **365 days**.
- Runtime: **not re-probed**. No dispatcher probe was authorized; no test runner, provider or lat CLI was run.

## Verified in source

- Contract type, statuses and fields: `engine/markets.ts:171-225`.
- Signing validation and gates: `engine/marketing-contracts.ts:404-680`.
- Delivery, payment, default and lien handling: `marketing-contracts.ts:812-1456`.
- Settlement maths: `engine/specialty-contracts.ts:207-221`; fallback `engine/timing-curves.ts:1111`, `:1137`.
- Standing and default memory: `marketing-contracts.ts:999`, `:1334-1368`; `engine/buyer-standing.ts:100-135`.
- Readouts: `tools/registry/quotes.ts:703-794`.
- Deadlines: `engine/observe-alerts.ts:525-553`.
- Invariants: `engine/state/invariants.ts:1649-1661`.

## Not verified

- A seed-42 365-day run and terminal state (not run).
- Contract profitability (not run; one seed would not establish it).
- Exhaustive enumeration of every forward-related sale outlet beyond the traced delivery path.

## Queries used

`rg`: `ForwardMarketingContract|contractSettlementCents|CONTRACT_FALLBACK_FACTOR|recordDefaultReputation`; `sign_forward_contract|signForwardContract|sign_contract`; `reputationPriceMultiplier|reputationTermsMultiplier|reputationServiceFeeMultiplier|COUNTERPARTY|getBuyerStanding`; `namedDeadlines|paymentDay`.

## Evidence-class summary

| Class | Notes |
|---|---|
| source-verified | all technical claims |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | prompt notes FWD-01..04 used as leads only, rechecked |

## Verdict

**Partially functional.** Technical support is partial; economics not established.

## Enhancement pass

Re-verified against current source (runtime not re-probed; setup unchanged: seed 42, current ruleset, standard diversified farm, 365 days):

- FWD-A1 zero-spot caller price: `engine/marketing-contracts.ts:528-529` - reproduced; scope corrected because `tools/registry/markets.ts:558-564` always passes the catalog base price to the engine.
- FWD-A2 silent blacklist skip: `marketing-contracts.ts:1073-1077`, `buyer-standing.ts:147-155` - reproduced (`buyerStandingBlock`, bare `continue`).
- FWD-A3 `get_contract_terms` filter: `tools/registry/quotes.ts:716-721` - reproduced; sibling `get_contract_settlement` filters correctly at `:772-774`.
- FWD-L1 default pricing: `marketing-contracts.ts:1337-1342`; `timing-curves.ts:1111`, `:1137` - reproduced.
- FWD-L2 helper attribution: `specialty-contracts.ts:207`; `market-sale-paths.ts:338` - reproduced.
- FWD-L3 FWD-01/FWD-02: `quotes.ts:723-730`, `:735-744` - still do not reproduce.
- NEW-01 caller-self-attested capacity: `tools/registry/markets.ts:553`, `:571-573`; `marketing-contracts.ts:440-464`; catalog authority used elsewhere at `tools/registry/logistics.ts:686`.

What could not be re-verified: a seed-42 365-day run and terminal state, contract profitability, and exhaustive enumeration of forward-related outlets (no probe authorized).

Queries used: `grep` for `signForwardContract`, `capacityBu|basePriceCentsPerUnit`, `buyerStandingBlock`, `forwardDefaultOutcome`, `settleDueForwardContracts`; direct reads of `engine/marketing-contracts.ts`, `engine/buyer-standing.ts`, `engine/timing-curves.ts`, `engine/specialty-contracts.ts`, `engine/market-sale-paths.ts`, `engine/market-system.ts:400-459`, `engine/observe-alerts.ts:510-553`, `tools/registry/quotes.ts:700-794`, `tools/registry/markets.ts:500-619`.

Evidence-class summary (enhancement): source-verified - all findings; committed-artifact - none; runtime-probed - none; historical - prompt notes FWD-01..04, rechecked (FWD-01/02 still not reproducible, FWD-04 attribution still stale).
