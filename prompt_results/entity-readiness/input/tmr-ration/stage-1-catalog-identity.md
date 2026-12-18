# Stage 1 — Catalog identity

**Stage result: Partially functional.**
Price identity is catalog-authoritative; the prompt's "components and species scope
from catalog authority" clause is **not** literally satisfied in current source —
those are engine constants, not catalog fields (finding TMR-08).

## Gate classification

| Gate | Result | Evidence |
|---|---|---|
| Exposed — exactly one catalog row + one purchase/feed action, complete schemas | pass | one `tmr-ration` row in `feed.json`; `InputProductSchema` closed; `order_input` / `mix_tmr` / `manage_livestock action=feed` registered |
| Reachable — cash/herd/storage | pass | catalog price 45 c/kg; dairy feed list names `tmr-ration`; kg feed lots are not storage-capacity gated |
| Executed — one expense / unique lot | pass | see [stage 2](stage-2-purchase-and-lot.md) |
| Effective — live ration evaluation | pass | see [stages 3–4](stage-3-component-gate.md) |
| Observable / recoverable | pass | catalog row + tool readouts |
| Settled / durable | pass | ledger-derived |
| Repeatable / economical | pass (mechanics) / not evidenced (economics) | TMR-07 |

## Complete trace

| Public tool | Handler | Mutation | Night caller | Observation | Ledger effect | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|
| `order_input` | `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` (`order_input`, order 51) | schedules `input_delivery`, posts prepaid/cash | `src/farmbench/engine/input-market.ts#deliverDueInputOrders` mints `L-PO-…` lot | `get_observation` / `market_input_quote` shows pending order | debit `prepaid_expenses`, credit `cash` at order; inventory/prepaid at delivery | `src/farmbench/catalog/data/products/feed.json#tmr-ration`, `src/farmbench/catalog/products.ts#InputProductSchema`, `#placeInputOrder` | source-verified / committed-artifact |
| `mix_tmr` | `inputs.ts#inputsToolEntries` (`mix_tmr`, order 51.1) | creates `TMR-<year>-<day>-<n>` lot with persisted `components` | none at mix time; night reads the lot when fed | `get_observation.tmrMixing` (`observe.ts#tmrMixing`) | fuel + wear posting | `inputs.ts#TMR_HAY_SPEC`…`#TMR_MINERAL_SPEC`, `#rationLot` | source-verified |
| `manage_livestock action=feed` | `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock` → feed handler | debits inventory lot, stamps `herd.feedLot` | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` → `herdDiscipline` | `herdRationProjection`, `get_herd_status` | feed expense at consumption | `registry-livestock.ts#evaluateRation` call (l.640), `#feedLot` stamp (l.970) | source-verified |

## Evidence matrix

| Claim | Class | Source symbol | Result |
|---|---|---|---|
| Exactly one `tmr-ration` catalog row | committed-artifact | `catalog/data/products/feed.json` l.101 (single occurrence across `catalog/data/`) | **supports** |
| Catalog price authority; caller price cannot set it | source-verified | `feed.json#tmr-ration.base_price.amount_cents=45`, `products.ts#InputProductSchema` (`additionalProperties:false`), `input-market.ts#placeInputOrder` (l.662, 757–775) | **supports** |
| Closed schemas for the feed product and feed actions | source-verified | `products.ts#InputProductSchema`; `inputs.ts#mix_tmr.inputSchema` (`additionalProperties:false`); `registry-livestock.ts#manageLivestock` action table | **supports** |
| Row carries **components** and **species scope** | source-verified | `products.ts#InputProductSchema` has no such fields; `feed.json#tmr-ration` has only `id/name/category/base_price/price_index/supplier_id/notes/provenance` | **contradicts** (TMR-08) |
| Components are engine-owned | source-verified | `livestock-ration.ts#TMR_COMPONENTS` (l.92), `#SPECIES_RATIONS.dairy_cow` (l.84) | **supports** |
| Dairy species may eat the SKU | committed-artifact / source-verified | `catalog/data/animals/animals.json#dairy_cow.feed` includes `tmr-ration`; `registry-livestock.ts` l.554–556 rationAllowed | **supports** |
| `supplier_id` null on a priced row needs an explicit supplier | source-verified | `feed.json#tmr-ration.supplier_id=null`; `inputs.ts` l.179–186 (undefined supplier → `UNKNOWN_ID`) | **supports** (TMR-10) |

## Resolved since prior audit

- Prior "catalog price authority, closed schemas" remains source-verified.
- Prior claim that components/species scope came from the feed catalog is **corrected**:
  they are engine constants (`TMR_COMPONENTS`, `SPECIES_RATIONS`).

## Findings touching this stage

TMR-08 (Low), TMR-10 (Low). See [findings-and-fixes.md](findings-and-fixes.md).
