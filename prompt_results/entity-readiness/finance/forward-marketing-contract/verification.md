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
