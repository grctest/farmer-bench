# Stage 3 — Digestate as inventory

**Verdict: partial.** The lot carries real kg and value, reaches NAV once and is refused at every owned sale path; its id is not stable across a retire/rebuild, and its published value implies an N/P/K analysis that the nutrient hand-off never applies (Stage 4).

## Complete trace

| Gate | Current reality | Exact source symbol | Evidence class |
|------|-----------------|---------------------|----------------|
| Lot mint | `settleBiogasRevenue` appends `{ id: 'DIGESTATE-<digesterId>-<year>', productId: 'digestate', quantity: digestateKg, unit: 'kg', valueCents: digestateKg × 2 }` exactly once per settlement. | `diversified-enterprises.ts:1347`, `:1362-1371` | source-verified |
| Quantity / value | `digestateKg = max(1, head × DIGESTATE_KG_PER_HEAD_PER_SEASON=10)`; `DIGESTATE_VALUE_CENTS_PER_KG = 2`; handling cost 1c/kg posted separately (not into lot value). | `diversified-enterprises.ts:291-293`, `:1280-1282` | source-verified |
| Bookkeeping | inventory debit / other_income credit at value; fertilizer debit / cash credit at value (cost basis); fertilizer debit / cash credit at handling cost. | `diversified-enterprises.ts:1301-1346` | source-verified |
| NAV | `collectRawSums` inventory bucket sums every lot's `valueCents`; no digester-specific double count. Forced basis applies inventory haircut 0.85 uniformly. | `scoring.ts:771-779`, `:1032`, `:1055` | source-verified |
| Cannot be relabelled as saleable grain | `byproductSaleGate('digestate')` → `NOT_SELLABLE`, reason 'digestate is applied to fields rather than sold', `enablingTool: 'apply_digestate'`; called by `market-system.ts` spot/elevator settlement block (`:1550-1560`), `market-channels.ts#sell_direct` (`:476-488`), `markets-specialty.ts` (`:908-921`). `sell_product` redirects a digestate lot to crop tools (`cropSaleRedirectFor`) which then refuse it. | `diversified-enterprises.ts:303-326`; `market-system.ts:1550`; `market-channels.ts:476`; `markets-specialty.ts:908`; `markets.ts:972-985`; `market-sale-redirect.ts:22-56` | source-verified |
| Provenance field | **Absent**: the lot has only `id`, `productId='digestate'`, `quantity`, `unit`, `valueCents`; no `source`/`provenance` field. Gate keys on `productId`, which is sufficient for the sale block but gives no hedge against a future relabel. | `diversified-enterprises.ts:1364-1370` | source-verified |
| Observation | `get_enterprise_status` publishes `digestateLots: [{lotId, quantityKg, valueCents}]`; `get_inventory` shows the lot generically. | `diversification.ts:512-537`; `registry/observe.ts` | source-verified |
| Consumption | `apply_digestate` finds the first `productId==='digestate' && quantity>0` lot and calls `consumeInventoryQuantity` which pro-rates value and drops a fully consumed lot; no second cash credit. | `diversified-enterprises.ts:1584-1607`; `storage-logistics.ts:873-917` | source-verified |
| Invariants | `assertUniqueIds` rejects duplicate inventory lot ids; money/finite checks on lot value and quantity. | `state/invariants.ts:1357-1377`, `:1558-1566` | source-verified |
| Scheduler / Night caller | None: lot creation is inside the synchronous settlement tool. | `diversified-enterprises.ts` only caller `diversification.ts:357` | source-verified |
| Recovery | No digestate lot exists until settlement; `NO_DIGESTATE_INPUT` maps to `INVENTORY_SHORT` + `engineCode` in the tool, with `enablingTool: 'settle_biogas_revenue'` from the engine. | `diversification.ts:408-416`; `diversified-enterprises.ts:1588-1593` | source-verified |

## Evidence matrix

| Claim | Verdict | Evidence |
|-------|---------|----------|
| Real quantity and value in inventory | Pass | `diversified-enterprises.ts:1362-1371` |
| Reaches NAV once | Pass | `scoring.ts:771-779` |
| Cannot be relabelled as a saleable grain lot | Pass | `byproductSaleGate` callers listed above |
| Unique id across retire/rebuild | **Fail (F-02)** | id derived from reusable digester id at `:1347`, `:529-542` |
| Provenance distinguishes it from an input | Gap (former F-03 historical) — handled by productId gate, no explicit provenance field | `:1364-1370` |
| Value matches nutrient content actually applied | **Fail (F-03)** | value priced as full N/P/K at `:292`, only N applied at `:1628-1632` |

## Resolved since prior audit

- "byproductSaleGate blocking relabelling are live" confirmed: the gate is called at the spot/elevator settlement block, `sell_direct`, specialty settlement and `sell_product` redirection. Not re-reported as open.
- The historical "digestate lot has no provenance distinction" finding is **not** reproduced as an exploit: the sale gate keys on the dedicated `productId='digestate'`, so an input lot cannot be relabelled into a digestate sale. It is retained only as a Low robustness note (no explicit `source` field) inside F-03's fix, not as a separate open finding.

## Findings

F-02 (High, duplicate lot id after retire/rebuild), F-03 (High, N/P/K valuation vs N-only application). See [findings-and-fixes.md](findings-and-fixes.md).
