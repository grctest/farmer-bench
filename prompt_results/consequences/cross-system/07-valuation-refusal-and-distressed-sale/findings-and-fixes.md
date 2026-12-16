# Findings and fixes - valuation, refusal and distressed sale

## Resolved since prior audit
No prior cross-system audit exists. Adjacent `crops/`, `animals/` and `equipment/` audits are historical only. Nothing to mark resolved.

## F-07-01 - Medium - buyer-default cascade is read but never written
- **Evidence class**: source-verified for the readers/writers; committed-artifact for the same conclusion in `lat.md/marketing-channels.md`.
- **Where**: `src/farmbench/engine/marketing-contracts.ts#buyerDefaultKey` (builder), read at `#settleDueForwardContracts` (deferred-pay haircut) and in `src/farmbench/engine/observe-views.ts`; cleared by `src/farmbench/tools/registry/market-channels.ts` appeal (`clearBuyerDefaultMarkers`). A grep of `buyer_default` across `src/farmbench` finds no writer that appends the marker.
- **Persisted before/after**: `programsState.applications` never gains `buyer_default:<contractId>`; the haircut branch is dead; the appeal's clear path is a no-op.
- **Ledger/NAV effect**: `BUYER_DEFAULT_HAIRCUT_PCT` and `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT` never reach cash or receivable value.
- **Exact fix**: either wire the default workflow (buyer payment fails at `paymentDay` -> append `buyerDefaultKey(contract.id)`, move buyer standing and blacklist through `recordDefaultReputation`) or remove the dead reads and the appeal's clear branch and document buyer default as out of scope.
- **Negative regression**: force a deferred-pay miss -> marker written once, next settlement applies the published haircut, appeal clears it once and restores standing only by the recorded outcome.
- **Positive regression**: on-time deferred payment -> no marker, full receivable at par.

## F-07-02 - Low - scheduled collection posts without a ledger once-key
- **Evidence class**: source-verified.
- **Where**: `src/farmbench/engine/marketing-contracts.ts#settleDueCollections` posts `cash`/`marketing` and removes the scheduled item in one state write; the notice id is `NOTICE-COLLECTION-<item.id>`.
- **Effect**: idempotency is structural (item removal) rather than journal-keyed. A replay that restores the scheduled row while keeping the ledger would double-post; normal snapshot replay restores both together, so this is a hardening gap, not a demonstrated double-post.
- **Exact fix**: pass `settlement:collection:<item.id>` as the `postLedgerEntry` once-key and restore/heal the scheduled row from the journal on replay.
- **Negative regression**: re-run the same evening with the item restored -> second posting refused by the once-key.
- **Positive regression**: normal collection posts once and removes the item.
