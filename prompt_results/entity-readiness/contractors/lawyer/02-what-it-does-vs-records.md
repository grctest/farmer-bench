# Stage 2 — What it actually does versus what it only records

**Stage verdict: Partial.** The lawyer's reply is persisted and its state-derived verdict really gates three sale tools, but the verdict is not bound to any contract, counterparty or terms, and the gate is one-sided (a clear review unlocks nothing; a blocked review only closes outlets).

Audit frame: seed `farmbench-lawyer-audit-2026` · ruleset `standard` · opening scenario: shipped default home-place farm · horizon 365 days. No runtime probe.

## Evidence matrix

| # | Claim | Class | Exact source |
|---|---|---|---|
| 1 | A request persists one `ConsultationRecord` (id, specialist, topic, brief, fee, request/arrival dates, brief quality, conflict flag, expiry) | source-verified | `src/farmbench/engine/consultation.ts#ConsultationRecord` (consultation.ts:213-261); `#requestConsultation` :507-522 |
| 2 | The Night pass resolves due replies and persists `confidence`, `suggestion`, `conflictNoted` and (for contract topic) `contractReview` | source-verified | consultation.ts:593-712 |
| 3 | `contractReview` is derived from the reply (confidence/suggestion), never from tool arguments | source-verified | `#contractReviewVerdict` consultation.ts:126-135; write :708-710; invariant :1626-1629 |
| 4 | `contractReviewFor` takes the latest resolved contract-topic record and computes staleness from the persisted expiry | source-verified | consultation.ts:1320-1347 |
| 5 | `contractReviewBlock` returns a block only when a review is stale or `blocked`; it is `null` when no review exists | source-verified | consultation.ts:1355-1377 |
| 6 | The block is consumed by exactly four call sites in three tools: `sell_forage`, `sell_product` (two paths), `sell_direct` | source-verified | `src/farmbench/tools/registry/markets.ts:178, 775, 1034`; `src/farmbench/tools/registry/market-channels.ts:502` |
| 7 | The review reads no contract, counterparty, lien, price or terms state: the only inputs are the brief string's length, the specialist constants and the seeded draw | source-verified | consultation.ts:367-586, 593-712; `ConsultationRecord` :213-261 has no contract/counterparty field |
| 8 | No lien-release guard consumes lawyer advice: `lienSaleGuard` reads only `programsState.applications` and the collateral id | source-verified | `src/farmbench/engine/lender.ts#lienSaleGuard` (lender.ts:844-871) |
| 9 | No negotiation path consumes lawyer advice: negotiation modules never import or read consultations; `counterpartyKind` is derived from counterparty ids only | source-verified | `src/farmbench/engine/negotiation.ts#counterpartyKind` (negotiation.ts:32-67); no `consult`/`contractReview` match in `src/farmbench/tools/registry/advanced-systems-negotiation.ts` |
| 10 | No dispute subsystem exists to consume it: the string/symbol `dispute` has no match anywhere in `src/farmbench`; the nearest complaint and grievance systems do not read consultations | source-verified | repository-wide grep of `src/farmbench` for `dispute` (0 matches); `src/farmbench/engine/community.ts` and `tools/registry/community.ts` have no `consult`/`contractReview` match |
| 11 | No contract lifecycle path consumes it: `sign_marketing_contract` and `settleDueForwardContracts` never call `contractReviewBlock` | source-verified | `tools/registry/markets.ts:437`; `engine/marketing-contracts.ts#settleDueForwardContracts` :832; only four `contractReviewBlock` call sites exist (row 6) |
| 12 | A cleared second opinion does **not** update or clear `contractReview` | source-verified | `#resolveSecondOpinion` consultation.ts:1084-1177 writes only `secondOpinion`; `contractReviewFor` :1320-1347 reads only `contractReview`/confidence/suggestion |
| 13 | The gate is one-sided: with no advice it is neutral, and a `clear`/`downgraded` verdict has no consumer that admits or improves anything | source-verified | consultation.ts:1355-1377; all call sites are refusal paths (row 6) |

## Full trace

```
manage_consultation action=request specialistId=lawyer topic=contract brief=...
  → registry/consultation.ts:174-210  requestConsultation(...)
  → consultation.ts:367-586         fee debit, record append, reply day = clock + 6
  → finance-system.ts:184          advanceConsultationNight(next, clock, seed) every Night
  → consultation.ts:605-712        draw on 'consult.reliability'; confidence/suggestion;
                                   contractReview = contractReviewVerdict(...)
  → consultation.ts:1320-1377      contractReviewFor / contractReviewBlock
  → markets.ts:178,775,1034        sellFinishedGoodLot, sell_forage, sell_product
  → market-channels.ts:502         sell_direct
  → refusal code CONTRACT_REVIEW_REQUIRED / CONSULT_STALE (no positive branch)
```

The advice never reaches the contract system: `sign_marketing_contract` (`markets.ts:437`) and forward-contract settlement (`marketing-contracts.ts:832`) have no consultation import or read. It never reaches the lien system (`lender.ts:844`), negotiation (`negotiation.ts:32`), or any dispute/complaint path.

## Gate assessment

| Gate | Result |
|---|---|
| Effective | Partial — the verdict changes a real sale outcome, but only at three product-sale tools and only negatively. |
| Observable | Partial — the verdict is in `status`; the advice alert does not publish the verdict, and a stale lawyer review produces no alert (LAW-12). |
| Settled | Pass for the fee (stage 10). |
| No fee without advice | Partial — the fee is charged at request and the reply is produced at arrival; the final-day arrival case is reported as LAW-15. |

## Findings

- **LAW-08 (High)** — the review is unbound to any contract and economically one-sided.
- **LAW-10 (High)** — the second-opinion recovery cannot clear the contract gate.
- **LAW-11 (Medium)** — legal advice can carry crop-action suggestions and crop enabling tools.
- **LAW-06 (High)** — the main sale and contract outlets bypass the gate.
