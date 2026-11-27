# Verification — `option position`

## Evidence classes

- **source-verified** — read directly from current `src/` in this audit.
- **committed-artifact** — dated root README/CHANGELOG statement, not runtime proof.
- **runtime-probed** — none (no dispatcher probe, `bun test`, check chain, or live provider; no operator authorization).
- **historical** — prior audit/design claims, not used to establish status.

## Declared frame

seed `1` (declared only), ruleset `standard`, shipped opening market/finance state, 365 days / 1,460 ticks. No probe executed.

## Symbol status

| Prompt-cited symbol | Status | Evidence |
|---|---|---|
| `optionPremiumCentsPerUnit` | present, default volatility 20, catalog floor | `engine/options.ts:48-57,90,136-161` |
| `shouldExerciseOption` / `settleOptionPosition` | present | `engine/options.ts:379-440` |
| `optionSettlementCashFlowCents` | present, live in `financial-lifecycle.ts` | `engine/options.ts:469-487`; `financial-lifecycle.ts:24,93` |
| `advanced-systems.ts` option tools | present | `tools/registry/advanced-systems.ts:167,676,863` |
| `ForwardMarketingContract` / `FUTURES_INITIAL_MARGIN_RATE` / `futuresSettlementEntries` | present (cross-check only) | `engine/markets.ts`, `engine/market-system.ts` |
| `lienSaleGuard` / `COVENANT_CHECK_DAY` / thresholds | present | `engine/lender.ts:34,66-88,661-691,795+` |
| `COUNTERPARTY` / `reputationPriceMultiplier` / `recordDefaultReputation` | present | `engine/reputation.ts:18-42,106-126,255-266` |
| option-specific standing wiring | present via `standingPriceFactor`, not `reputationTermsMultiplier` | `options.ts:122-128`; `advanced-systems.ts:760` |
| `runTick` / `postLedgerEntry` / `computeNav` / `assertStateInvariants` | present | cited in stage files |
| `scoreEventResponse` payout | advisory-only per prompt guardrail; not treated as payout | `engine/events.ts` |

## Cross-checks performed

Read relevant lat.md design docs and root README/CHANGELOG; traced registry → schemas → availability → dispatcher validation → handlers → engine → Night lifecycle → observation → ledger/NAV → invariants; searched callers of every named helper. Confirmed engine-close-only pricing, no double premium at expiry, Night auto-settlement/margin calls, and the standing-factor mismatch between position and ledger (OP-02).

## Not done

No runtime calls, tick advances, seed playthrough, tests, full check chain, live provider, or writes outside this output folder.
