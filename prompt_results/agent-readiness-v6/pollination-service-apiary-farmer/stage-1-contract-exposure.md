# Stage 1 — Contract exposure

**Verdict:** Partially functional. `manageApiaryContracts` exposes `offers`, `accept_contract` and `inspect_contracts` with a permissive schema, but `cancel_contract` is not routed by `invokeApiaryTool` (F100-02) and the public description omits the contract actions/keys (F100-03).

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Contract handler actions | `registry-apiary-contracts.ts#manageApiaryContracts` (`inspect_contracts` :227, `offers` :234, `cancel_contract` :263, `accept_contract` :316) | source-verified | pass (handler) |
| Provider router | `apiary.ts#invokeApiaryTool:17-24` forwards only `offers`, `accept_contract`, `inspect_contracts` | source-verified | **F100-02** |
| Tool description | `apiary.ts#apiaryToolEntries:44-46` — "list and accept seasonal pollination offers" only | source-verified | **F100-03** |
| Schema keys / validation | `offerId` :317, `hiveCount` :318, positive-integer check :384-391, `maxHives` cap | source-verified | pass |

## Complete trace

- **Exposed:** one `manage_bees` registry entry; schema admits `action`, `offerId`, `fieldId`, positive-integer `hiveCount` — but description omits them (F100-03).
- **Reachable:** offers derive from crop bloom windows; fields/hives are real.
- **Executed:** router forwards only three actions; `cancel_contract` falls through to `manageBees`, so its branch is dead (F100-02).
- **Effective:** `accept_contract` reserves living own-farm colonies and stamps `fieldId` on `apiarySeams` (`:443-457`).
- **Observable/recoverable:** `inspect_contracts` routed; `settlementDueDay` disclosed at `:472`; cancellation recovery unreachable (F100-02).
- **Settled/durable:** contract persisted with unique offer id; invariants bound state.
- **Repeatable/economical:** one contract/year; a second cycle needs cancellation to free colonies, currently blocked (F100-02).
- **Finding links:** F100-02, F100-03.

## Renewal (current source)

Renewed 2026-11-30: F100-02 open — `cancel_contract` not in the `invokeApiaryTool` routing set. Current symbols: `bees.ts` rent-out branch, `rentedHivesForField`, `cancel_contract`, `invokeApiaryTool`, `apiarySeams`. Historical stage analysis above is retained.
