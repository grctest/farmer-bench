# Forward marketing contract — entity readiness audit

Prompt: `prompts/plan-prompt/finance-06-forward-marketing-contract.md`. Snapshot `04d291f4c`.

## Verdict

| Axis | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — engine-priced signing, bounded basis/floor, delivery settlement, shortfall buyback, default memory and deferred payment are live; the buyback lien has no consumer and the shortfall hits standing twice. |
| Economic viability | **Not verifiable** — no authorized fixed-seed run. |

Persona record: seed `1`, default ruleset, standard opening scenario, 365-day horizon. No probe run; runtime **not re-probed**.

## Documents

[stage-1-identity-and-terms.md](stage-1-identity-and-terms.md) · [stage-2-opening-and-eligibility.md](stage-2-opening-and-eligibility.md) · [stage-3-pricing-and-settlement-math.md](stage-3-pricing-and-settlement-math.md) · [stage-4-nightly-life-and-deadlines.md](stage-4-nightly-life-and-deadlines.md) · [stage-5-cross-instrument-gates.md](stage-5-cross-instrument-gates.md) · [stage-6-reputation-and-standing.md](stage-6-reputation-and-standing.md) · [stage-7-observation-and-alerts.md](stage-7-observation-and-alerts.md) · [stage-8-failure-modes-and-recovery.md](stage-8-failure-modes-and-recovery.md) · [stage-9-profit-invariants-repeatability.md](stage-9-profit-invariants-repeatability.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Key source anchors

`src/farmbench/engine/markets.ts#ForwardMarketingContract` · `src/farmbench/engine/marketing-contracts.ts#signForwardContract` · `#settleDueForwardContracts` · `#forwardOfferPriceCents` · `#priceHtaContract` · `src/farmbench/engine/market-sale-paths.ts#contractSettlementCents` · `#CONTRACT_FALLBACK_FACTOR` · `src/farmbench/tools/registry/markets.ts#sign_marketing_contract` · `src/farmbench/tools/registry/market-channels.ts#appeal_contract_default`.
