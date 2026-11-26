# Verification — collateral and lien

## Method

Source-first; read `lat.md/*.md` (non-test) + root `README.md`/`CHANGELOG.md`; verified citations with `grep -rnw`/`grep -n` against `src/farmbench`. No `bun test`, full check chain, dispatcher probe or live provider. No source/test/catalog/config/`lat.md/`/`plan-prompt/` modification.

## Symbol/tool verification

| Cited | Result | Evidence |
|---|---|---|
| `LENDER_COVENANTS`, `COVENANT_THRESHOLDS`, `COVENANT_CHECK_DAY`, `GUARANTEE_FEE_BPS` | present | `engine/lender.ts:55,69,77,965` |
| `lienSaleGuard`, `SALE_REQUIRES_LIEN_RELEASE`, `pledgedSaleAllowed` | present | `lender.ts:650,663,668` |
| Live `lienSaleGuard(...)` call sites | 16 (not 17) | enumeration in stage 3 → F-08 |
| `recordCollateralPledge`, `recordLienRelease`, `hasLienPayoff` | present | `lender.ts:490,602,542` |
| `record_collateral_pledge`, `record_lien_release` tool names | **absent** | 0 hits → F-15 |
| `pledge_collateral`, `release_lien`, `pay_off_lien`, `get_lender_status` | one registration each | `finance-credit.ts:640,730,808`; `finance.ts:933` |
| `loanId` in fallback schema | **absent** | 0 hits → F-01 |
| `COUNTERPARTY`, `reputation*` | present | `reputation.ts:18,75,81,93` |
| `TOOL_REGISTRY`/`providerVisibleTools`/`exportToolSchemas`/`availableToolsForState`/`validateToolArgs`/`normalizeToolArgKeys`/`invokeTool`/`buildObservation` | present | as in operating-line pack |
| `runTick`, `postLedgerEntry`, `computeNav`, `assertStateInvariants` | present | `tick.ts:80`, `ledger.ts:141`, `scoring.ts`, `state/invariants.ts` |

## Trace completion

Registry → schema → availability → dispatcher → handler → `lender.ts`/`finance-credit.ts` → `finance/lending-night.ts` → `observe.ts` → `ledger.ts`/`scoring.ts` → `state/invariants.ts` traversed. Gaps: F-01, F-08, F-09, F-13, F-15, F-16.

## Claims not made

No runtime success, no profit figure, no second-year persistence assertion. Reference/changelog statements are **committed-artifact**/**historical** only.
