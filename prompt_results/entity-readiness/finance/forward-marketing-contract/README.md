# Forward marketing contract - entity readiness audit

Entity: `forward contract` (Forward, a forward/deferred/HTA/basis/min-price sale contract).
Method: source-only re-audit of current `src/` on 2026-12-13; no tests, dispatcher probes,
live providers or runtime runs were executed. Claims are labelled source-verified,
committed-artifact, runtime-probed or historical.

## Verdict

- Overall: **Partially functional** (technical support), **not established** (economics).
- Technical support: signing, delivery settlement, shortfall/default penalties,
  deferred-pay collection, roll/cancel and force-majeure relief are registered, reachable,
  dispatched and settle from persisted state. Two advertised branches are defective/dead
  (roll pricing, buyer-default cascade).
- Economic viability: not established. No fixed-seed 365-day run was executed and no
  forward-specific committed artifact proves a positive expected effect; one seed would not
  establish entity profitability.

## Fixed audit setup

- Seed/ruleset/scenario/horizon: none executed (source-only). Runtime: not re-probed.

## Severity counts

- Critical: 0
- High: 2 (FWD-05, FWD-06)
- Medium: 1 (FWD-07)
- Low: 2 (FWD-08, FWD-09)

## Prior caveats re-checked

- FWD-01 (term readout prices every row off the corn quote): **resolved** in current
  `get_contract_terms`, which prices each row with `marketPrice(market, contract.cropId)`.
- FWD-02 (force-majeure readout caller-labelled): **resolved** at every read site; the tool
  derives filed/inspector/weather evidence from persisted state and ignores caller booleans.
- FWD-03 (next-year delivery deadline): **resolved** and not re-reported.
- FWD-04 (prompt settlement-symbol attribution): informational; `contractSettlementCents` is
  the specialty-contract helper, while forward delivery settles through
  `settleDueForwardContracts` + `sellSpotLot`.

## Deliverables

| File | Stage |
| --- | --- |
| [stage-1-identity-terms.md](stage-1-identity-terms.md) | 1. Identity and terms |
| [stage-2-opening-eligibility.md](stage-2-opening-eligibility.md) | 2. Opening and eligibility |
| [stage-3-pricing-settlement-math.md](stage-3-pricing-settlement-math.md) | 3. Pricing and settlement math |
| [stage-4-nightly-life-deadlines.md](stage-4-nightly-life-deadlines.md) | 4. Nightly life and deadlines |
| [stage-5-cross-instrument-gates.md](stage-5-cross-instrument-gates.md) | 5. Cross-instrument gates |
| [stage-6-reputation-standing.md](stage-6-reputation-standing.md) | 6. Reputation and standing |
| [stage-7-observation-alerts.md](stage-7-observation-alerts.md) | 7. Observation and alerts |
| [stage-8-failure-modes-recovery.md](stage-8-failure-modes-recovery.md) | 8. Failure modes and recovery |
| [stage-9-profit-invariants-repeatability.md](stage-9-profit-invariants-repeatability.md) | 9. Profit, invariants and repeatability |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings with exact fixes and regression scenarios |
| [verification.md](verification.md) | Sources read, commands not run, evidence classes |

## Primary source anchors

- `src/farmbench/engine/markets.ts#ForwardMarketingContract`, `#contractPricingType`.
- `src/farmbench/engine/marketing-contracts.ts#signForwardContract`,
  `#settleDueForwardContracts`, `#priceHtaContract`, `#contractRollOutcome`,
  `#contractCancelOutcome`, `#forceMajeureClaimStatus`, `#recordDefaultReputation` call sites.
- `src/farmbench/engine/market-sale-paths.ts#contractSettlementCents` (re-export),
  `#CONTRACT_FALLBACK_FACTOR` (re-export), `#contractFallbackPriceCents`.
- `src/farmbench/engine/timing-curves.ts#CONTRACT_FALLBACK_FACTOR`,
  `#contractSaleMode`, `#contractSettlementMode`.
- `src/farmbench/tools/registry/markets.ts` (`sign_marketing_contract`, `price_hta`),
  `src/farmbench/tools/registry/advanced-systems.ts` (`roll_forward_contract`,
  `cancel_forward_contract`, `claim_force_majeure`), `src/farmbench/tools/registry/quotes.ts`
  (`get_contract_terms`, `get_contract_settlement`), `src/farmbench/tools/registry/market-channels.ts`
  (`appeal_contract_default`, `get_market_standing`).
