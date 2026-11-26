# Verification — futures position

## Method

Source-first; read `lat.md/*.md` (non-test) + root `README.md`/`CHANGELOG.md`; verified citations with `grep` against `src/farmbench`. No `bun test`, full check chain, dispatcher probe or live provider. No source/test/catalog/config/`lat.md/`/`plan-prompt/` modification.

## Symbol/tool verification

| Cited | Result | Evidence |
|---|---|---|
| `FUTURES_INITIAL_MARGIN_RATE`, `FUTURES_MAINTENANCE_MARGIN_RATE` | present | `engine/markets.ts:75,82` |
| `_MAINTENANCE_MARGIN_RATE`, `_CARRY_BPS_PER_DAY`, `_CONVERGENCE_DAYS` | **absent** | 0 hits → F-11 |
| `FUTURES_CARRY_BPS_PER_DAY`, `FUTURES_CONVERGENCE_DAYS` | present | `markets.ts:85,88` |
| `futuresSettlementEntries` | present, 2 live callers | `market-system.ts:910,979,1399` |
| `ForwardMarketingContract` | present | `markets.ts:133` |
| `buy_futures`, `close_position`, `get_futures_positions` | one registration each | `markets.ts:795,933`; `quotes.ts:545` |
| `side`, `positionId` in fallback schema | **absent** | 0 hits → F-01 |
| `lienSaleGuard`, `SALE_REQUIRES_LIEN_RELEASE`, `COUNTERPARTY`, `reputation*` | present | `lender.ts:650,663`; `reputation.ts:18,75,81,93` |
| `TOOL_REGISTRY`/`providerVisibleTools`/`exportToolSchemas`/`availableToolsForState`/`validateToolArgs`/`normalizeToolArgKeys`/`invokeTool`/`buildObservation` | present | as in operating-line pack |
| `runTick`, `postLedgerEntry`, `computeNav`, `assertStateInvariants` | present | `tick.ts:80`, `ledger.ts:141`, `scoring.ts`, `state/invariants.ts` |

## Trace completion

Registry → schema → availability → dispatcher → handler → `markets.ts`/`market-system.ts` → `observe.ts` → `ledger.ts`/`scoring.ts` → `state/invariants.ts` traversed. Gaps: F-01, F-04, F-09, F-11, F-13.

## Claims not made

No runtime success, no profit figure, no second-year persistence assertion. Reference/changelog statements are **committed-artifact**/**historical** only.
