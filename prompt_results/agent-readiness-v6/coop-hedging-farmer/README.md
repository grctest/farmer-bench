# Co-op and price-hedging farmer - agentic readiness audit

**Overall verdict: Partially functional.** Technical support and economic viability are reported separately.

- **Technical result:** the co-op, forward-contract, option/futures, negotiation and reputation loops are registered, dispatched through handlers, settled by live Night systems and observable through read tools (source-verified). No runtime probe was run, so no dispatcher path is claimed to succeed end-to-end.
- **Economic result:** **Not verifiable** from source alone. No fixed-seed 365-day run was executed, so persona profitability is not claimed and no seed is assumed profitable.

## Audit header

| Field | Value |
| --- | --- |
| Prompt | `prompts/scenario-prompts/21-coop-hedging-farmer.md` |
| Ruleset | `realism_v1` (sole ruleset; `src/farmbench/engine/run-config.ts#resolveRunConfig` forces it) |
| Opening scenario | Canonical standard opening (`src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`) |
| Horizon | 365 crop days, 4 phases/day |
| Seed | Fixed seed 1 designated for any future probe; **no run executed in this audit** |
| Runtime | **Not re-probed** - source-only audit, no dispatcher probe authorization |
| Evidence classes used | `source-verified`, `committed-artifact`, `historical` (none `runtime-probed`) |

## Documents

| File | Stage |
| --- | --- |
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation reads |
| [stage-2-coop.md](stage-2-coop.md) | Co-op membership, capital calls, failure |
| [stage-3-forward-contracts.md](stage-3-forward-contracts.md) | Forward contracts, HTA, roll/cancel/force-majeure |
| [stage-4-options-futures.md](stage-4-options-futures.md) | Options and futures |
| [stage-5-negotiation-sale.md](stage-5-negotiation-sale.md) | Negotiation and negotiated sale |
| [stage-6-reputation-collections.md](stage-6-reputation-collections.md) | Reputation and collections |
| [stage-7-profit-repeatability.md](stage-7-profit-repeatability.md) | Profit reconciliation and repeatability |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings with fixes and regressions |
| [verification.md](verification.md) | Coverage, evidence classes, limitations |

## Severity summary

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 0 |
| Medium | 0 |
| Low | 2 |

Findings: `F21-A` (Low, carried open: negotiated-sale quantity fallback) and `F21-B` (Low: buyer-default collection recovery constant is zero, so the scheduled collection path never books).

## Blockers

- No runtime evidence: a public-dispatcher, fixed-seed probe would be required to upgrade any stage from source-verified to runtime-probed.
- Economic viability cannot be established without executing the persona over 365 days; reference-run profitability is explicitly not treated as persona proof.
