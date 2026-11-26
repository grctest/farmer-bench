# Verification — term loan

## Method

Source-first; read `lat.md/*.md` (non-test) + root `README.md`/`CHANGELOG.md`; verified every cited symbol/tool name with `grep` against `src/farmbench`. No `bun test`, full check chain, dispatcher probe or live provider. No source/test/catalog/config/`lat.md/`/`plan-prompt/` file modified.

## Symbol/tool verification

| Cited | Result | Evidence |
|---|---|---|
| `issueTermLoan`, `creditDecision`, `LENDER_COVENANTS`, `COVENANT_CHECK_DAY`, `COVENANT_THRESHOLDS` | present | `finance.ts:368`, `credit.ts:211`, `lender.ts:55,77,69` |
| `applyRatingEvent` | present but `'defaulted_loan'` event uncalled | `credit.ts:424,430,443` → F-02 |
| `recordDefaultReputation` | present; lender never calls it | `reputation.ts:209`; `marketing-contracts.ts:941,1281` |
| `refinance_loan`, `request_credit`, `get_lender_status`, `get_credit_status`, `pledge_collateral`, `release_lien`, `pay_off_lien` | one registration each | `grep -n "name: '<tool>'"` |
| `issue_term_loan` | **absent** | 0 hits → F-06 |
| `TOOL_REGISTRY`/`providerVisibleTools`/`exportToolSchemas`/`availableToolsForState`/`validateToolArgs`/`normalizeToolArgKeys`/`invokeTool`/`buildObservation` | present | `tools/registry.ts:401,541,607,519`; `runner/tool-validation.ts:39`; `registry-types.ts:311`; `engine/observe.ts` |
| `runTick`, `postLedgerEntry`, `computeNav`, `assertStateInvariants` | present | `tick.ts:80`, `ledger.ts:141`, `scoring.ts`, `state/invariants.ts` |

## Trace completion

Registry → schema → availability → dispatcher → handler → `engine/finance.ts`/`credit.ts`/`lender.ts` → `finance/lending-night.ts` → `observe.ts` → `ledger.ts`/`scoring.ts` → `state/invariants.ts` traversed. Gaps: F-01, F-02, F-03, F-06, F-09, F-10, F-13.

## Claims not made

No runtime success, no profit number, no second-year persistence assertion. Reference/changelog statements are **committed-artifact**/**historical** only.
