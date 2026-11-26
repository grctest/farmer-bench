# Verification — forward marketing contract

## Method

Source-first; read `lat.md/*.md` (non-test) + root `README.md`/`CHANGELOG.md`; verified citations with `grep` against `src/farmbench`. No `bun test`, full check chain, dispatcher probe or live provider. No source/test/catalog/config/`lat.md/`/`plan-prompt/` modification.

## Symbol/tool verification

| Cited | Result | Evidence |
|---|---|---|
| `ForwardMarketingContract` + statuses | present | `engine/markets.ts:126-130,133` |
| `contractSettlementCents` | present in `specialty-contracts.ts:168`, **not** `market-sale-paths.ts` | F-07 |
| `CONTRACT_FALLBACK_FACTOR` | present in `timing-curves.ts:1013`, **not** `market-sale-paths.ts` | F-07 |
| `get_contract_terms`, `get_contract_settlement` | one registration each | `quotes.ts:595,641` |
| `settle_forward_contract` | **not registered** | only literal at `quotes.ts:668` → F-14 |
| `sign_marketing_contract`, `price_hta`, `roll_forward_contract`, `cancel_forward_contract`, `claim_force_majeure` | one registration each | `markets.ts:338,472`; `advanced-systems.ts:985,1132,1277` |
| `lienSaleGuard`, `SALE_REQUIRES_LIEN_RELEASE`, `COUNTERPARTY`, `reputation*` | present | `lender.ts:650,663`; `reputation.ts:18,75,81,93` |
| `TOOL_REGISTRY`/`providerVisibleTools`/`exportToolSchemas`/`availableToolsForState`/`validateToolArgs`/`normalizeToolArgKeys`/`invokeTool`/`buildObservation` | present | as in operating-line pack |
| `runTick`, `postLedgerEntry`, `computeNav`, `assertStateInvariants` | present | `tick.ts:80`, `ledger.ts:141`, `scoring.ts`, `state/invariants.ts` |

## Trace completion

Registry → schema → availability → dispatcher → handler → `marketing-contracts.ts`/`specialty-contracts.ts`/`timing-curves.ts` → `observe.ts` → `ledger.ts`/`scoring.ts` → `state/invariants.ts` traversed. Gaps: F-01, F-07, F-09, F-14.

## Claims not made

No runtime success, no profit figure, no second-year persistence assertion. Reference/changelog statements are **committed-artifact**/**historical** only.
