# Findings and fixes — the pollination-service apiary farmer (renewed analysis, 2026-11-30 current-source trace)

Audit control: seed **1** (recorded, **not executed**); ruleset `standard`; opening scenario `standard`; horizon 365 days / 1460 ticks. No runtime provider, dispatcher probe, or `bun test` run. All claims **source-verified** against current `src/farmbench`; catalog/reference artifacts are labelled **committed-artifact**. Regression scenarios are proposed, not executed. No fix was applied.

## Resolved since the prior audit

- **F100-01 (was High) — RESOLVED.** `bees.ts` branches on `direction === 'rent-out'` and posts `debit cash / credit custom_work` with cash synced; booking-fee settlement, `settlementDueDay` deadline readout and `fieldId` stamped on `apiarySeams` are live.

## Still open

### F100-02 — Medium — cancel_contract unreachable from public manage_bees

**source-verified.** `cancel_contract` is implemented (`tools/livestock/registry-apiary-contracts.ts:263`, removes the contract and frees `apiarySeams`) but `invokeApiaryTool` (`tools/livestock/apiary.ts:17-24`) routes only `offers`/`accept_contract`/`inspect_contracts` to `manageApiaryContracts`. The public tool cannot cancel or release colonies.

**Fix (exact symbol):** add `cancel_contract` to the routing condition in `src/farmbench/tools/livestock/apiary.ts#invokeApiaryTool` and to the `manage_bees` description; keep the window/guard codes.

**Positive regression:** accept then cancel before `startDay`; assert `apiaryContracts` shrinks and ids leave `activePollinationContractColonyIds`; **Negative regression:** cancel after window elapsed or twice; assert `POLLINATION_WINDOW_ELAPSED` then `NOT_FOUND` with unchanged state.

### F100-03 — Low — contract sub-API undiscoverable in tool description

**source-verified.** `apiaryToolEntries` (`tools/livestock/apiary.ts`) describes only "list and accept seasonal pollination offers"; `inspect_contracts`, `cancel_contract`, `offerId` and `hiveCount` are not disclosed although the generated schema admits them.

**Fix (exact symbol):** extend the description in `src/farmbench/tools/livestock/apiary.ts#apiaryToolEntries` or add a dedicated `manage_apiary_contracts` entry.

**Positive regression:** the provider schema shows the action alternatives and required keys; **Negative regression:** an unknown action still returns `VALIDATION_ERROR` with no state mutation.

