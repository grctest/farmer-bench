# Verification — option position

## Method

Source-first; read `lat.md/*.md` (non-test) + root `README.md`/`CHANGELOG.md`; verified citations with `grep` against `src/farmbench`. No `bun test`, full check chain, dispatcher probe or live provider. No source/test/catalog/config/`lat.md/`/`plan-prompt/` modification.

## Symbol/tool verification

| Cited | Result | Evidence |
|---|---|---|
| `optionPremiumCentsPerUnit`, `shouldExerciseOption`, `settleOptionPosition`, `optionSettlementCashFlowCents` | present | `engine/options.ts:114,347,358,437` |
| `optionPremiumCentsPerUnit` has one `export`; grep earlier reported 1 file (the definition) + callers via other names | present | `options.ts:114` |
| `open_option`, `settle_option`, `get_options` | one registration each | `grep -n "name: '<tool>'"` → `advanced-systems.ts:669,851,166` |
| `side`, `positionId`, `exercise` in fallback schema | **absent** | 0 hits in `input-schema-fallbacks.ts` → F-01 |
| `lienSaleGuard`, `SALE_REQUIRES_LIEN_RELEASE`, `COUNTERPARTY`, `reputation*` | present | `lender.ts:650,663`; `reputation.ts:18,75,81,93` |
| `TOOL_REGISTRY`/`providerVisibleTools`/`exportToolSchemas`/`availableToolsForState`/`validateToolArgs`/`normalizeToolArgKeys`/`invokeTool`/`buildObservation` | present | as in operating-line pack |
| `runTick`, `postLedgerEntry`, `computeNav`, `assertStateInvariants` | present | `tick.ts:80`, `ledger.ts:141`, `scoring.ts`, `state/invariants.ts` |

## Trace completion

Registry → schema → availability → dispatcher → handler → `options.ts`/`financial-lifecycle.ts`/`market-system.ts` → `observe.ts` → `ledger.ts`/`scoring.ts` → `state/invariants-advanced-systems.ts` traversed. Gaps: F-01, F-09, F-13.

## Claims not made

No runtime success, no profit figure, no second-year persistence assertion. Reference/changelog statements are **committed-artifact**/**historical** only.
