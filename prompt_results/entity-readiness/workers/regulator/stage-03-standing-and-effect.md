# Stage 3: Standing and effect

## Claim under audit

Verify regulator's persisted standing changes real buyer price/terms through `reputationPriceMultiplier`/`reputationTermsMultiplier`, not a caller label.

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `REGULATOR_COMPLIANCE_WEIGHT=0.25`; `regulatorComplianceFactor(state)` reads `getReputationScore(state, COUNTERPARTY.regulator)` and folds 25% of the price-multiplier deviation into every buyer's price and terms (`buyer-standing.ts:53-72,100-116`). | source-verified | Regulator standing is a live cross-buyer price/terms input. |
| `getBuyerStanding` is the canonical resolver used by `sell_spot` and other outlets; `buyerStandingBlock` returns `BUYER_SUSPENDED` for a blacklisted buyer. | source-verified | Effect reaches every priced outlet via one authority. |
| Runtime probe status | not-probed | No fixed-seed public-dispatcher probe was run (no explicit operator authorization). All runtime-success claims are therefore not re-probed; source-derived arithmetic and caller-chain proofs only. |

## End-to-end trace

| Gate | Public tool / schema | Registration & availability | Handler → engine mutation | Scheduler / Night caller | Persisted state & invariant | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Price | no caller score argument | n/a | `getBuyerStanding` computes score/compliance factor from state | sale handlers consume the resolver each invocation | regulator score persists | echoed through buyer standing reads | price multiplier multiplies realized sale cents | `buyer-standing.ts#regulatorComplianceFactor`, `#getBuyerStanding` | source-verified |
| Terms | same resolver | n/a | `termsMultiplier` also multiplied by `complianceFactor` (`:114-116`) | n/a | n/a | n/a | no separate regulator fee, but terms move | `buyer-standing.ts:114-116` | source-verified |

## Verdict

**Fully functional (effect).** Regulator standing changes both price and terms across all priced outlets source-verified; the effect is deliberately attenuated to 25% of the reputation band. No runtime probe.

## Findings raised by this stage

No new finding; previously published gaps remain as recorded in `findings-and-fixes.md`.

## Regression scenarios

Positive: severe violation lowers regulator score and lowers every buyer's priceMultiplier. Negative: at neutral 50 the factor is exactly 1.0 and golden prices are unchanged.

## Audit frame

Seed `farmbench-audit-052`; ruleset `standard`; opening scenario `buildStartingState(catalog) default opening, day 1 morning`; horizon 365 days / 1460 phase ticks. Runtime was not re-probed — see the evidence matrix.
