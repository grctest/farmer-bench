# Stage 4 - Collection

**Persona intent.** Collect deferred-pay receivables, survive a buyer default through the published
haircut or a delayed collection, appeal a blacklist, and reconcile cash/NAV once.

**Evidence basis.** seed: none executed (source-only); rulesetId: `realism_v1`; opening scenario:
`standard`; horizon: 365 days / 1,460 ticks. No dispatcher probe was run.

**Stage verdict: Not functional.** The deferred receivable itself posts and clears correctly, but
there is no genuine buyer-default event: the only writer of the buyer-default marker is the farm's
own shortfall, which then punishes the buyer and the farm's own receivable. The delayed-collection
arm is arithmetically unreachable, and the appeal always grants.

## Evidence matrix

| Function | Public tool/action & schema | Registration / availability | Handler | Engine mutation | Night/scheduler caller | Persisted state & invariants | Observation / alert | Ledger / NAV settlement | Exact source symbols | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Delivery settlement | automatic when a contract is due at its delivery slot | no tool; markets system | `settleDueForwardContracts` sells matching lots at contract price × standing × grade, books shrink/drying | inventory down; cash or `receivables` up; contract status | `createMarketSystem` every phase | contract fields + `grossDeliveredQuantity`, `scaleShrinkQuantity`, `dryingFeeCents`; invariant reconciliation (see CDM-01) | `receipt` on contract; `get_contract_settlement` | `sellSpotLot` posts `cash`/`receivables` debit, `crop_sales` credit, `storage` debit for drying | `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts` line 832; `src/farmbench/engine/markets.ts#sellSpotLot` line 932 | source-verified |
| Deferred payment | automatic on/after `paymentDay` in evening | no tool | pays `receivableCents` minus optional buyer haircut | cash up; receivable 0; contract settled | `settleDueForwardContracts` evening branch lines 863-935 | `receivableCents` zeroed; `status: settled` only from `pending_payment` | ledger memo | cash debit, marketing debit (haircut), receivables credit | `marketing-contracts.ts` lines 863-935 | source-verified |
| Buyer-default haircut | automatic, only if `buyer_default:<contractId>` marker exists | marker written by seller-shortfall path | haircut = 50% of receivable; write-off notice; optional collection | blacklists buyer, docks standing 25, `recordDefaultReputation` | evening settlement | marker in `programsState.applications`; `marketSalePaths.blacklistedBuyers`, `counterpartyStanding` | `BUYER_DEFAULT`, `BUYER_DEFAULT_WRITE_OFF` notices | 50% of receivable never reaches cash | `marketing-contracts.ts#BUYER_DEFAULT_HAIRCUT_PCT` line 148; branch lines 936-1038 | source-verified |
| Seller shortfall marker | automatic at contract settlement | no tool | on shortfall writes `buyerDefaultKey(contract.id)`, docks buyer standing, calls `recordDefaultReputation(buyer)` | marker + standing + reputation | settlement | same marker read as a buyer default | `CONTRACT_DEFAULT` notice | buyback via `payOrAccrue`, lien scheduled | `marketing-contracts.ts` lines 1367-1411; `#buyerDefaultKey` line 151 | source-verified |
| Delayed collection | no tool | scheduled item kind `collection` | `settleDueCollections` posts amount when due in evening | cash up, scheduled item removed | called from settlement; no producer | unique id `COLLECT-<contractId>` | `COLLECTION_RECEIVED` | cash debit, marketing credit | `marketing-contracts.ts#settleDueCollections` line 323 | source-verified |
| Collection booking | inside buyer-default branch | n/a | `recoverableCents = haircut × BUYER_DEFAULT_COLLECTION_RECOVERY_PCT` | books collection only if > 0 | n/a | `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT = 0` | `COLLECTION_PENDING` only in that branch | would recover later | `marketing-contracts.ts` lines 156-163, 940-1035 | source-verified |
| Appeal default | `appeal_contract_default`, phase `M/A/E` | `marketChannelsToolEntries`, order 79, domain `markets` | requires buyer blacklisted + evidence argument + corroborating marker/notice; 25,000c fee | clears blacklist, +10 standing, restores reputation, clears violations | none | `marketSalePaths`, `reputation`, `programsState.applications` | `APPEAL_GRANTED` notice | fee marketing debit / cash credit | `src/farmbench/tools/registry/market-channels.ts#appeal_contract_default` line 269; `marketing-contracts.ts#appealEvidenceSatisfied` line 174 | source-verified |

## Trace details

1. **Receivables post once.** A deferred-pay delivery routes revenue to `receivables`
   (`sellSpotLot(..., 'receivables')`), stores the amount on the contract, and zeroes it at payment.
   The ledger identity holds: cash debit + marketing debit (haircut) = receivables credit.
2. **The buyer-default marker has the wrong writer.** `buyerDefaultKey` is documented as "marking a
   buyer default on one deferred-pay contract" (`marketing-contracts.ts:150-153`). The only writer in
   the tree is the *seller-shortfall* branch at lines 1367-1377. So a farm that under-delivers marks
   its own contract as buyer-defaulted; when the deferred payment arrives the farm loses 50% of its
   own receivable, the buyer is blacklisted, and the buyer's standing and reputation are docked
   twice (once at shortfall, once at payment). The documentation statement in
   `lat.md/marketing-channels.md` that "no current public workflow writes that marker" is
   contradicted by this writer.
3. **No genuine buyer default exists.** Nothing in the engine makes a buyer fail to pay: the
   payment branch always pays unless the marker is present, and the marker comes only from the
   seller. A buyer-nonpayment event would need its own seeded or state-derived trigger.
4. **Delayed collection is dead arithmetic.** `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT` is 0, so
   `recoverableCents` is always 0 and no `collection` scheduled item is ever created;
   `settleDueCollections` therefore has no producer. The only outcome is the immediate write-off.
5. **Appeal.** The seeded `draw` is computed and returned as `reviewDraw`, but `granted` is the
   literal `true`; the outcome is decided solely by `appealEvidenceSatisfied`, which accepts *any*
   `buyer_default:` marker (not scoped to the appealed buyer or contract), any safety-inspection
   notice, or a filed force majeure. The 25,000c fee is charged on the granted path.
6. **Invariant coupling.** If delivery produced scale shrink or moisture-excused bushels, the
   contract state written before collection is already invalid (CDM-01), so the Night close fails
   before the receivable can mature.

## Findings

- **CDM-01 (Critical):** settlement can write invariant-invalid contract state before collection.
- **CDM-04 (High):** seller shortfall is recorded as a buyer default and haircuts the farm's own
  receivable.
- **CDM-07 (Medium):** appeal always grants; draw unused; evidence unscoped.
- **CDM-08 (Medium):** delayed collection unreachable; no genuine buyer-default event.
