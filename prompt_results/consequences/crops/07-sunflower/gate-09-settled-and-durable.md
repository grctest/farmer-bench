# Gate 9 - Settled and durable

Verdict: **Functional with pricing caveat.** Postings are single-shot and keyed, and NAV reads stored lots; the failed-IP-lot amount is wrong (F2) but is still posted once.

Audit identity: seed 1, standard ruleset, 365-day horizon (730 for rollover), full observability, herd livestock detail, baseline perturbation, standard difficulty, pragmatist stance. No runtime probe was run.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `harvest_field`, `sell_spot`, `settle_specialty_contract`, `manage_storage` |
| Registration and availability predicate | standard |
| Handler | `crop-completion-harvest.ts#applyHarvestCompletion`; `markets-tool-sell-spot.ts`; `markets-specialty.ts` |
| Engine mutation | balanced ledger entries; inventory decrement; once-key stamps |
| Scheduler/Night caller | `scheduler/index.ts#runScheduler` completion; `market-system.ts` Night |
| Persisted state | `ledger.postings`, lot state, `scheduled[]` markers, `incomePostedStamp`, `application` markers |
| Observation/alert | notices |
| Recovery action | none needed for durability |
| Buyer/disposal gate | settlement ticket / specialty posting |
| Ledger/NAV settlement | `ledger.ts#postLedgerEntry`; `scoring.ts#computeNav`; `terminalSettlementPosting` on forced basis |
| Source symbols | `elevator.ts#buildSettlementTicket`; `market-systems.ts` futures/expiry once keys; `crop-haul.ts#haulReceiptLotId`/`hasHaulReceipt`; `drying.ts#dryerBatchOnceKey`; `specialty-contracts.ts` settlement; `scoring.ts#computeNav` |
| Evidence class | source-verified |

## Durability checks

| Check | Result | Mechanism |
|---|---|---|
| Seed expense posted once per bound plant order | Yes | Scheduler posts on first bind; seed lot consumed once. |
| Harvest completion idempotent | Yes | `harvestToInventory` uses a deterministic lot id `L-<orderId>`; duplicate completion cannot mint a second lot. |
| Haul receipt single-shot | Yes | `haulReceiptLotId` + `hasHaulReceipt`. |
| Dryer batch once key | Yes | `dryerBatchOnceKey` for fuel and commercial fee. |
| Specialty settlement once | Posts once per call; no duplicate once-key was found for a repeated settle of the same lot, but the lot is consumed so a replay has no lot to settle. | `postSpecialtySettlement`; `consumeInventoryQuantity` |
| Futures/limit orders once | Yes | `onceKey` on exchange fees; order id-keyed notices. |
| NAV reads the same lot value the sale prices | Yes | `computeNav` -> inventory book values; sale min() with the engine quote. |

## Caveat

Source-derived only: no replay was executed. The failed-lot amount bug (F2) is a
pricing defect, not a double-post; the ledger stays balanced because the payable
is clamped at zero.
