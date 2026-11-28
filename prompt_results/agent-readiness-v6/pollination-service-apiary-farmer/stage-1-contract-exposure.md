# Stage 1 — Contract exposure

**Verdict:** Partially functional. `manageApiaryContracts` exposes `offers`, `accept_contract` and `inspect_contracts` with a permissive schema, but `cancel_contract` is not routed by `invokeApiaryTool`, and the public description does not disclose any contract action or key (F100-02/F100-03).

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Contract handler actions | `src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts` (`offers` :234, `inspect_contracts` :227, `accept_contract` :316, `cancel_contract` :263) | source-verified | pass (handler) |
| Provider router | `src/farmbench/tools/livestock/apiary.ts#invokeApiaryTool:13-26` routes only `offers`, `accept_contract`, `inspect_contracts` | source-verified | **F100-02** |
| Tool description | `apiary.ts#apiaryToolEntries:49-50` — "list and accept seasonal pollination offers" only | source-verified | **F100-03** |
| Schema keys | `offerId` :317, `hiveCount` :318, positive-integer check :384-395, `maxHives` cap :391 | source-verified | pass |

## Complete trace

- **Exposed:** `manage_bees` is one registry entry; generated schema admits `action`, `offerId`, `fieldId` and positive-integer `hiveCount`; **no missing alias in schema**, but the description omits them (F100-03).
- **Reachable:** offers derive from crop bloom windows and catalog apiary rules; fields and hives are real.
- **Executed:** `invokeApiaryTool` forwards only the three listed actions; `cancel_contract` falls through to `manageBees`, so its branch is dead (F100-02).
- **Effective:** `accept_contract` reserves living colonies and stamps `fieldId` on `apiarySeams` (:443-457).
- **Observable/recoverable:** accept data now includes `settlementDueDay`; cancellation recovery is unreachable (F100-02).
- **Settled/durable:** contract persisted in `state.apiaryContracts` with unique offer id.
- **Repeatable/economical:** one contract per year; second cycle needs cancellation to free colonies, which is blocked.
- **Finding links:** F100-02, F100-03.
