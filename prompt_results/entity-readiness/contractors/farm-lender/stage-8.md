# Stage 8 — Cancellation, penalties and failure modes

**Bottom line:** Guard logic is mostly specific and non-destructive (`NOT_PLEDGED`, `NO_HOLD`, `CREDIT_DENIED`, `SALE_REQUIRES_LIEN_RELEASE`), but two rejection codes emitted by the credit handlers are not in the registered result-code union and therefore become `HARNESS_ERROR` at the dispatcher. `clear_supplier_hold` removes holds with no cause or payment, including all holds when `supplierId` is omitted. **Partially functional.**

## Full trace

| Trace element | Reality | Exact source symbols | Evidence class |
|---|---|---|---|
| Public tool / action + exact schema | `record_credit_denial(product)`, `record_returned_payment(supplierId)`, `clear_supplier_hold(supplierId)`, `release_lien(collateralId)`, `pledge_collateral(collateralId)`, `pay_off_lien(collateralId)` | `finance-credit.ts:485-521,624-690,696-796,802-875,881-938` | SV |
| Registration / availability predicate | M/A/E; no prerequisite on having a hold/pledge — those are handler rejections | `finance-credit.ts:485-488,618-621,696-699,802-805,881-884`; `registry.ts:498-517` | SV |
| Handler | Denial writes an `unverified_denial_claim:` marker and returns `ADVISORY_ONLY`; returned payment posts 3,500¢, downgrades rating, adds hold; clear hold filters hold keys (no `supplierId` = all holds); release requires pledge + payoff; payoff posts debt payment and writes payoff marker | `finance-credit.ts:491-521,808-875,887-938,624-690,702-796` | SV |
| Engine mutation | `recordLienRelease` re-checks pledge and payoff before writing; `recordCollateralPledge` idempotent; `hasLienPayoff` idempotent | `lender.ts:403-415,455-470,515-541` | SV |
| Scheduler / Night caller | Night covenants can default an uncured breach and freeze the line at day 275 | `lending-night.ts:131-177`; `lender.ts:769-799,811-847` | SV |
| Persisted state + invariants | Rejection paths return the original state object; idempotent keys avoid duplicate notices; rating markers replaced | `finance-credit.ts:504-521,637-653,906-912`; `invariants.ts:826-833` | SV |
| Observation / alert | `NOTICE-RETURNED-PAYMENT`, `NOTICE-HOLD-CLEARED`, `NOTICE-LIEN-RELEASE` and covenant/line freeze notices; specific codes on rejection | `finance-credit.ts:852-865,920-933,675-685`; `lender.ts:755-765,835-845` | SV |
| Ledger / NAV settlement | Returned-payment fee posts to `fines`/`cash`; payoff posts `operating_loan`/`cash`; denial and clear-hold post nothing | `finance-credit.ts:813-825,758-774,491-521,887-938` | SV |
| Unregistered codes | `ADVISORY_ONLY` (line 514), `UNKNOWN_COLLATERAL` (562), `PAYOFF_REQUIRED` (646) are absent from `TOOL_RESULT_CODES`; dispatcher converts unknown codes to `HARNESS_ERROR` and records a harness fault | `finance-credit.ts:514,562,646`; `tool-codes.ts:138-494`; `dispatcher.ts:1408-1421` | SV |
| Sale gate on pledged collateral | `lienSaleGuard` returns `SALE_REQUIRES_LIEN_RELEASE` when pledged without release; wired at many outlets but not `sell_structure` or `settle_specialty_contract` | `lender.ts:562-592`; `structures.ts:63-150`; `markets-specialty.ts:762-845` | SV |

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Denial is provenance-only and cannot mint a government-direct unlock | SV | `finance-credit.ts:491-521`; `commercialDenialOnRecord` in `credit.ts` |
| Denial path is non-destructive | **Fails** | Unregistered code → harness fault, and mutated state is still committed (FL-01) |
| Unknown collateral rejected specifically | **Fails** | `UNKNOWN_COLLATERAL` unregistered (FL-05) |
| Payoff-required rejected specifically | **Fails** | `PAYOFF_REQUIRED` unregistered (FL-05) |
| Hold cannot be cleared without cause | **Fails** | `clear_supplier_hold` unconditionally filters hold keys (FL-07) |
| Lien cannot be released wrongly | SV | `recordLienRelease` requires pledge + payoff |
| Failed path cannot mint cash | SV | Rejections return unchanged ledger/state |

## 7 gates

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | — |
| Reachable | Pass | — |
| Executed | Partial | Guard handlers run, but three codes fault at the boundary |
| Effective | Partial | Liens/payoffs real; holds bypassable |
| Observable/recoverable | Partial | Codes are specific in intent, but harness faults break recovery |
| Settled/durable | Pass | No cash minted on rejected paths |
| Repeatable/economical | Partial | Repeated denial/hold calls consume rounds |

Related findings: **FL-01**, **FL-05**, **FL-06**, **FL-07**.
