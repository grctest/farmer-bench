# Gate 9 — Settled and durable

## Verdict

**Partially functional.** Ledger postings are balanced, once-keyed and durable; winter loss, disposal, sale and contract settlement post exactly once. One invalid settle path (F-09: `retire_enterprise target=apiary`) and one economic gap (F-01: unreachable paid pollination) remain.

## Trace tuple

| Required element | Current evidence |
|---|---|
| Public tool/action and schema | `manage_bees` (`establish`, `feed`, `treat`, `requeen`, `split`, `harvest`, `clean_storage`, `dispose_colony`, `sell_hive`, `accept_contract`, `cancel_contract`), `sell_product`, `manage_sprayer`. |
| Registration / availability | `manage_bees` unconditional; `sell_product` eligibility per F-14. |
| Handler | `manageBees*`, `harvestApiaryHoney`, `manageApiaryContracts`, `createApiarySystem`, `sellLivestockProduct`, `retire_enterprise`. |
| Engine mutation | `postLedgerEntry` / `postOnceKeyedLedgerEntry`; winter write-off postings to `losses`/`apiary`; pollination settlements to `cash`/`custom_work` and `contractor_expense`/`cash`; finance.cashCents synced via `accountBalanceCents`. |
| Scheduler / Night caller | `createApiarySystem` posts winter feed expense and winter-loss write-off; contract settlement only when `day >= contract.endDay && phase === 'night'`; `pollinationSettlementOnceKey(contractId, yearIndex)`. |
| Persisted state | `state.ledger.postings[]` (with `onceKey`), `state.finance.cashCents`, `state.apiaryContracts[].settlementCents/settlementKind/feeFactor/depositAppliedCents`, `state.notices`, `apiaryColonyHighWater`. |
| Observation / alert | `inspect_contracts`, `get_apiary_quality.chainAudit`, `get_chain_audit`; `APIARY_WINTER_LOSS` and `APIARY_CONTRACT_CANCELLED` notices. |
| Recovery action | `cancel_contract` refunds the deposit once (`pollinationDepositRefundOnceKey`); `clear_honey_residue`; re-establish after loss. |
| Buyer / disposal gate | `disposeColony` (write-off) / `sellHiveColony` (cash) both post once and remove the colony; `CONTRACT_REVIEW_REQUIRED` guards accepted contracts; `sellHiveColony` refuses `NO_LIVE_COLONY`, `HONEY_WITHDRAWAL_ACTIVE`, `COLONY_DISTRESSED`. |
| Ledger / NAV settlement | `computeNav` = sum `apiary[].valueCents` (haircut 0.85) + `honeyGradeCents` book overlay; `forcedLiquidationNav` treats apiary as sellable. Repayment/expense entries are balanced double-entry. `assertApiaryContracts` recomputes `settlementCents` from `settlementKind`, `feeFactor`, `fulfilledColonies`. |
| Exact source symbols | `ledger.ts#postLedgerEntry`, `#postOnceKeyedLedgerEntry`, `#accountBalanceCents`; `bees.ts#createApiarySystem`, `#disposeColony`, `#sellHiveColony`, `#reconcileApiaryContractsAfterColonyLoss`; `apiary-booking-fee.ts#pollinationSettlementOnceKey`; `scoring.ts#computeNav`; `invariants-livestock.ts#assertApiaryContracts`; `diversification.ts` retire branch. |
| Evidence class | `source-verified`. No runtime probe. |

## Duplicate-completion / replay review

- **Settlement:** one `apiary:pollination-settlement:{offerKey}:{yearIndex}` per contract-year; a re-entered contract cannot re-settle. Deposit once-key retained across cancellation.
- **Winter loss:** gated on `winterLossAppliedYearIndex !== yearIndex` and only fires on `day 365 night`; survivor stamp written in the same tick.
- **Disposal / sale:** colony removed from `state.apiary`; replay yields `UNKNOWN_ID`.
- **Feed / treat / requeen / split / clean / water:** each consumes an inventory lot or keyed ledger row; `water` keyed per day+actionId; fares no duplicate.
- **Harvest:** one per apiary day (`lastHoneyHarvestYearIndex/Day`), `lots` counted by `ledger.postings.length + 1`.
- **Durability:** all postings are append-only in `state.ledger`; `nextPostingSequence` prevents rollback id reuse.
- **Known break:** `retire_enterprise target=apiary` sets accepted contracts to `settled` with `fulfilledColonies:0` but omits `settlementCents`/`settlementKind`, which `assertApiaryContracts` rejects (F-09); it also removes apiary value with no ledger write-off and leaves inventory honey untouched.
