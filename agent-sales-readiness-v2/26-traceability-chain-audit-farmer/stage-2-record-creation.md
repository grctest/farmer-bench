# Stage 2 — Record creation

The agent needs `recordChainAudit` to be callable through the public tool surface and to mutate a durable record that downstream systems use. The tool now exists and writes invariant-checked rows, which closes the main v1 gap; but the records are still only written for livestock/bees lifecycle duties unless the agent calls the tool explicitly, and nothing about a record stamps lineage onto a lot.

## What works

- `record_chain_audit` is registered in `src/farmbench/tools/registry/foundation.ts:162-166` with a description naming `chainId`, `dutyId`, `status`, `evidenceTool` and `note`, and dispatched at `:744-802`.
- The handler validates `dutyId` against `allDuties()` and `chainId` against `LIFECYCLE_CHAINS` (`:747-776`), then calls `recordChainAudit` (`:784-790`) and returns the newly appended row (`:791-801`). A bad id yields `VALIDATION_ERROR` with the allowed ids. [[lat.md/compliance-trade#Compliance and trade integrity#Chain audit and verification]]
- `recordChainAudit` (`engine/chain-audit.ts:85-115`) returns new state with `chainAudit.records` appended and capped at 64 (`:110`) plus `lastAuditYearIndex`/`lastAuditDay`; `assertChainAudit` validates it (`state/invariants-advanced-systems.ts:224,1003-1009`).
- Internal writers remain: seven `manage_livestock` follow-ups (`tools/livestock/registry-livestock-followups.ts:92,266,331,591,644,705,760`) and a `manage_bees` harvest (`registry-apiary-harvest.ts:313`). [[lat.md/tool-domains#Tool domains#Registry groups]]

## What is broken or missing for an AI agent

- Creating a record does **not** change any lot: `recordChainAudit` only appends to `state.chainAudit`; it does not write `lot.origin`, `seedLotId`, `harvestReport` or `processedFromLotId`. A "complete" audit row therefore cannot make a missing lineage field appear. (F-01, F-07)
- Crop harvest and value-added processing settlement have no `recordChainAudit` caller: the `crop-season` and `value-added` duties in `LIFECYCLE_CHAINS` are `missing` until the agent files them by hand. (F-01)
- Only the *presence* of a row is checked by `chainAuditReport` (last matching row wins, `chain-audit.ts:38-40`); a `waived` duty counts toward `complete === total` only if status is literally `complete` (`:66-73`), so an agent can file evidence that never clears `auditReady`. (F-04)

## How to fix

1. Make `record_chain_audit` optionally accept a `lotId` and stamp an `origin` reference onto that lot through the same state update, so a closed duty and a traceable lot are the same fact.
2. Call `recordChainAudit` from harvest settlement (`crop-completion.ts:1100+`) and value-added processing (`value-added-processing.ts:569`) with the lot id and `evidenceTool`.
3. Treat `waived` with an `evidenceTool` as satisfying `auditReady` or document that only `complete` counts; surface the rule in the tool description.

## Evidence

`foundation.ts:162-166,744-802`; `chain-audit.ts:85-115`; `invariants-advanced-systems.ts:224,1003-1009`; `registry-livestock-followups.ts:92,266,331,591,644,705,760`; `registry-apiary-harvest.ts:313`; `lifecycle-chains.ts:99-158,359-411`. Probe unavailable (EIO).
