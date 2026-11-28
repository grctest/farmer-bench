# Step 4 — Preserve order and draws

Hash-order obligations from `lat.md/design-decisions.md#Hash order` constrain every extraction. [source-verified / committed-artifact]

- `crop-completion.ts:2448` — `uniform(seed ?? 'farmbench', 'stones.damage', completedClock.day, …)`. The draw must remain at this exact point in the fold; moving it changes seed identity.
- `crop-completion.ts:2462,2494,2515` — three `postLedgerEntry` calls whose order is hash-relevant; conditional spreads at `:1745` and `:2318` must keep key presence unchanged.
- `bees.ts:958,1027,1394` — three `uniform(seed, 'apiary', …)` draws inside `createApiarySystem` (859) / inner `run` (846). Keep draw address (seed, stream, day, phase coordinate) and `apiary.filter` survivor order byte-for-byte.
- `tick.ts#CANONICAL_SYSTEM_ORDER` and `finance-system.ts#createFinanceSystem` subsystem order — do not reorder object keys or loops; the prompt-named anchors own these orders and are out of scope.

Early returns in `activateOperationWorkOrder` (`:158,169,172,175,184,189,202,231,253,261`) must keep their codes and payloads. [source-verified]
