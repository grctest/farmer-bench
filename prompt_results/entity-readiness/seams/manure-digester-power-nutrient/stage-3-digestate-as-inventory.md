# Stage 3 — Digestate as inventory

## Scope

The digestate lot carries a real quantity and value in inventory, reaches NAV once, and
cannot be relabelled as a saleable grain lot.

## Creation and identity

- Minted by `settleBiogasRevenue` (`diversified-enterprises.ts:1580,1597-1604`) as
  `{ id: 'DIGESTATE-<digesterId>-<year>', productId: 'digestate', quantity: digestateKg,
  unit: 'kg', valueCents: digestateValueCents }`.
- Quantity is derived from recorded head count: `max(1, head × 10)` (`:1513`), value is
  `kg × 2` (`:1514`), and the cash cost is separately booked (`:1515`).
- The lot is appended to `state.inventory`, which is the single inventory collection.

## NAV path (once)

- `collectRawSums` sums `state.inventory[].valueCents` into the inventory bucket
  (`scoring.ts:852-858`), so the lot raises NAV by `valueCents` once when minted and loses
  exactly that value when consumed (`consumeInventoryQuantity`, storage-logistics.ts:1036-1080;
  `applyDigestate` ledger credit inventory, `:1875-1895`).
- `assembleNav` applies `RAW_HAIRCUTS.inventory = 1` for the holding mark and
  `FORCED_LIQUIDATION_HAIRCUTS.inventory = 0.85` for liquidation (`scoring.ts:1164,1198`).
- The `inventory` ledger account is bookkeeping; NAV is driven by the lot's persisted
  `valueCents`, so the lot is not counted a second time through a ledger account.

## Cannot be relabelled or sold as grain

- `byproductSaleGate('digestate')` returns `NOT_SELLABLE`, reason
  `'digestate is applied to fields rather than sold'`, `enablingTool: 'apply_digestate'`
  (`diversified-enterprises.ts:332-359`).
- The gate is called on the consumed-lot path in `tools/settlement-guard.ts:87`,
  `markets-specialty.ts:929`, `market-channels.ts:509` (crop-arg path),
  `market-system.ts:1731` (lot productId), and observation `observe-views.ts:1712`.
- `consumeInventoryQuantity` only consumes by exact lot id; no sale path can consume it.
- `get_enterprise_status` publishes `digestateLots` with `lotId`, `quantityKg`,
  `valueCents` (`diversification.ts:566-577`), though the energy-export observation slice
  omits the lot (F5).

## Invariant and durability notes

- `assertInventorySeams` (`state/invariants-foundation.ts:139-176`) validates grade/seed
  seams only; there is no inventory id-uniqueness check. F1 can therefore persist two
  lots sharing `DIGESTATE-<id>-<year>` (both have positive `valueCents`, so the inventory
  bucket sums them; `consumeInventoryQuantity` would always select the first).
- The lot survives year boundaries unchanged; a second year's settlement creates a
  different id because the year is in the suffix.

## Stage evidence matrix

| Gate | Expected | Observed | Evidence |
|---|---|---|---|
| Exposed | id/quantity/value in public inventory read | yes via `get_enterprise_status`; sale gate registered | source-verified |
| Reachable | minted by real settlement | yes | source-verified |
| Executed | inventory + balanced ledger | yes (`inventory` debit / `other_income` credit) | source-verified |
| Effective | one NAV count at value | yes (`scoring.ts:852-858`) | source-verified |
| No relabel | every sale outlet rejects digestate | yes (`byproductSaleGate` callers) | source-verified |
| Durable | survives tick/year | yes | source-verified |
| Unique id | unique per settlement | no after retire+rebuild (F1) | source-verified |

## Stage outcome

**Fully functional** for the single-settlement path (`source-verified`); the duplicate-id
edge is a consequence of F1. Runtime probe not performed.

