# Stage 3: Standing and effect

## Claim under audit

Verify `DEFAULT_REPUTATION_SCORE=50`, banding, price/terms multipliers and `adjustReputation` change real economics from processor's persisted standing, not a caller label.

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `COUNTERPARTY` / reputation primitives | source-verified | `COUNTERPARTY` includes `processor:'processor'`, `regulator:'regulator'`, `inputSupplier:'input_supplier'` (`reputation.ts:18-42`); `createReputationState()` pre-seeds every `Object.values(COUNTERPARTY)` at `DEFAULT_REPUTATION_SCORE=50` (`:71,383-391`). `reputationBand` cuts at 85/65/35/15 (`:96-103`), `reputationPriceMultiplier=0.95+score/1000` and `reputationTermsMultiplier=0.9+score/500` (`:106-114`), `reputationServiceFeeMultiplier=2-priceMultiplier` (`:124-126`). `adjustReputation` validates id/delta, clamps 0..100 and persists a new record (`:199-242`). |
| `getBuyerStanding` multiplies `reputationPriceMultiplier(score)` by the regulator `complianceFactor` (`buyer-standing.ts:81-125`) | source-verified | Processor's score directly enters the price multiplier used by `send_to_processing`. |
| `futuresMaintenanceFloorCents` reads processor score as a 'broker standing' (`market-system.ts:968-976`); `optionPremiumTotalCents` reads it too (`advanced-systems.ts:753-761`) | source-verified | Processor standing has two additional economic readers, but with broker/option semantics. |
| Runtime probe status | not-probed | No fixed-seed public-dispatcher probe was run (no explicit operator authorization). All runtime-success claims are therefore not re-probed; source-derived arithmetic and caller-chain proofs only. |

## End-to-end trace

| Gate | Public tool / schema | Registration & availability | Handler → engine mutation | Scheduler / Night caller | Persisted state & invariant | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Standing read | no caller-supplied score argument in `send_to_processing` | n/a | `getBuyerStanding` derives score from `getReputationScore` (`:86-89`) | Night buyer-standing consumers use the same resolver | record persists via `adjustReputation` | tool echoes `processorStandingScore` and multiplier | payout = welfare-adjusted base × priceMultiplier (`registry/markets.ts:1345`) | `buyer-standing.ts#getBuyerStanding`, `reputation.ts#reputationPriceMultiplier` | source-verified |
| Terms | no processor-specific terms tool | n/a | `reputationTermsMultiplier` exists but is not applied to processor payouts; only the price leg is used | n/a | n/a | n/a | no processor terms settlement found | `reputation.ts#reputationTermsMultiplier` | source-verified |

## Verdict

**Partially functional (effect).** Persisted processor standing changes a real payout and two risk values source-verified. `reputationTermsMultiplier` is defined but has no processor-side caller; no runtime probe.

## Findings raised by this stage

### P-03 — Medium — Processor terms multiplier is published but unused

`reputationTermsMultiplier` is consumed by buyer standing generally (`buyer-standing.ts:114-116`) but `send_to_processing` reads only `priceMultiplier`; processor-specific credit terms never move.

**Fix:** Apply `getBuyerStanding(...processor).termsMultiplier` to a documented processor term (e.g. payment delay or weight tolerance) in `registry/markets.ts#marketsToolEntries`.

**Positive regression:** Lower processor score to 'watch' and assert a term changes alongside price.

**Negative regression:** Lower the score and assert both price and term remain unchanged; test must fail.

## Regression scenarios

Positive: neutral 50 → multiplier 1.0 exactly (`0.95+0.05`); a 15-point hit → 'watch' band and a lower payout. Negative: pass a forged `standingScore` argument to `send_to_processing` and confirm it is ignored.

## Audit frame

Seed `farmbench-audit-052`; ruleset `standard`; opening scenario `buildStartingState(catalog) default opening, day 1 morning`; horizon 365 days / 1460 phase ticks. Runtime was not re-probed — see the evidence matrix.
