# Stage 4 — Collection

**Status: defect (F-02 High); deferred-pay settlement and appeal mechanics otherwise source-supported.**

Run identity: 365-day season; `seed` / `rulesetId` / opening scenario not exercised. All claims `source-verified`.

## Evidence matrix

| Gate | Result | Evidence | Source |
|---|---|---|---|
| Exposed | Pass | `appeal_contract_default` (order 79, `M/A/E`, domain `markets`, schema requires buyer + evidence). | `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries` |
| Reachable | **Fail (F-02)** | Buyer-default haircut/collection branch requires a persisted `buyer_default:<contractId>` marker; no registered tool writes that marker. `appeal_contract_default` also requires the buyer to be on `blacklistedBuyers`, which is only written in the same unreachable branch. | `src/farmbench/engine/marketing-contracts.ts#buyerDefaultKey`; grep of all `applications` writers shows none emits it |
| Executed | Pass for deferred-pay payment | `settleDueForwardContracts` pays due `deferred_pay` receivables in the evening, emulating collection; `settleDueCollections` drains scheduled `collection` rows. | `#settleDueForwardContracts`, `#settleDueCollections` |
| Effective | Partial | Non-default payment clears the receivable and credits cash once (`DEFERRED-PAY:<id>` ledger once-key); default haircut/blacklist/standing/collection are dead without the marker. | `#settleDueForwardContracts` (duePayments block) |
| Observable | Pass | `namedDeadlines` surfaces deferred payment deadline with receivable amount and `get_contract_settlement`; `get_market_standing` shows defaults/blacklist/standing; `COLLECTION_PENDING`/`BUYER_DEFAULT_WRITE_OFF` notices exist. | `src/farmbench/engine/observe-alerts.ts`; `market-channels.ts` |
| Settled/durable | Pass | Receivable is a ledger asset counted by `computeNav`; payment replaces receivable with cash; invariant holds (`pending_payment` must carry positive receivable). | `src/farmbench/engine/scoring.ts#computeNav`; `state/invariants.ts` |

## Trace

- **Delivery settlement / deferred-pay**: when a `deferred_pay` contract settles, `sellSpotLot` posts `receivables` debit / `crop_sales` credit; the contract becomes `pending_payment` with `receivableCents`; at the evening of `paymentDay`, `settleDueForwardContracts` debits cash, credits receivables, zeroes `receivableCents`, and flips the contract to `settled` under once-key `DEFERRED-PAY:<id>`.
- **Buyer default branch (unreachable)**: reads `buyerDefaultKey(contract.id)` from `state.programsState.applications`; applies `BUYER_DEFAULT_HAIRCUT_PCT=0.5`; books loss to `marketing`; writes `buyerDefaultKey` bookkeeping? (no), adds buyer to `blacklistedBuyers`, subtracts 25 standing, emits `BUYER_DEFAULT` and `BUYER_DEFAULT_WRITE_OFF`, and schedules a collection at `paymentDay + BUYER_DEFAULT_COLLECTION_DELAY_DAYS` with `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT=0` (already 0 → no collection row). The branch is reachable only if a marker exists, and no public tool writes one.
- **Collections**: `settleDueCollections` runs only inside `settleDueForwardContracts` on the evening and only when `state.market.contracts` is defined; collection id is `COLLECT-<contractId>`; amount is `haircut * recovery%` (0 by default).
- **Appeal** (`appeal_contract_default`): requires the buyer on `blacklistedBuyers`; `appealEvidenceSatisfied` requires a non-empty evidence string plus corroborating state (buyer-default marker, safety inspection, or filed force-majeure); costs 25,000c; outcome is a seeded draw (`<0.5` grants); on grant removes the blacklist entry, +10 standing, clears buyer-default markers and restores 30 reputation points via `restoreDefaultReputation`. Without a marker, the appeal cannot be reached.

## Primary finding

- **F-02 (High)** — buyer-default haircut, delayed collection and `appeal_contract_default` form a closed advertised loop whose entry marker is never written by any public workflow. See [findings-and-fixes.md](findings-and-fixes.md) for the fix (add a buyer-nonpayment trigger or remove the advertised branch) and positive/negative regression scenarios.

## Conclusion

Deferred-pay collection and receivable clearing are real and NAV-consistent. The buyer-default side is dead code from the dispatcher surface: the persona cannot experience a buyer default, be blacklisted by one, or recover through the advertised appeal, which materially weakens the stage-4 promise.

