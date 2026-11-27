# Stage 6: Processor acceptance

**Auditor question.** Does rejection or yield dockage reduce cash?

## Design claim

A rejected or docked carcass load should not post a receivable.

## Source-verified evidence

`engine/livestock-processing.ts#processorDeliveryAcceptance` (`:738-778`) is called at `tools/registry/markets.ts:1294` and `tools/livestock/registry-livestock-depth.ts:563`; rejected loads return `DELIVERY_REJECTED` at `markets.ts:1301-1311` before the receivable (`:1396-1410`). Transport is now engine-derived via `processorTransportSettlement` (`:1319-1329`) with `transport`/`transportCondition` listed as ignored args (`:1350-1362`) — the previously caller-controlled uplift is closed.

## Runtime / artifact evidence

Source-verified caller chain only; no processor delivery occurred in the seed-1 crop-only year.

## Verdict

**WORKS — rejection fails closed and accepted payouts post receivables. Note `processorDeliveryAcceptance.priceMultiplier` is reported in the response but not applied; welfare reaches cash through `processorTransportSettlement` and buyer standing, and weight penalty is zero on accepted loads.**

## Fix

Remove or apply the redundant `priceMultiplier` in `send_to_processing` so there is one welfare-price authority; add an exploit test that argument-only transport cannot lift cash.

