# Stage 1 — Identity and catalog

Stakeholder: `input_supplier` (input supplier counterparty, reputation counterparty).

## Scope

Verify the catalog record or reputation key exists with the `COUNTERPARTY.inputSupplier`
key for input purchases, that `COUNTERPARTY`/`recordCommunityReputation` or the
neighbour catalog exposes `input_supplier`, and that its state is persisted rather than
a hard-coded display name.

## Evidence matrix

| Gate | Public surface / symbol | Schema / registration | Availability predicate | Handler / mutation | Persisted state | Evidence |
|---|---|---|---|---|---|---|
| Identity key | `src/farmbench/engine/reputation.ts:16` `COUNTERPARTY` (`inputSupplier: 'input_supplier'`, line 39) | — | — | — | seeded into `state.reputation.counterparties` | `source-verified` |
| Pre-seed | `src/farmbench/engine/reputation.ts:518` `createReputationState(Object.values(COUNTERPARTY))`, called at `src/farmbench/engine/scenario.ts:805` | — | — | — | `state.reputation.counterparties['input_supplier'] = {score:50,...}` | `source-verified` |
| Real supplier catalog ids | `src/farmbench/catalog/data/products/manifest.json` `supplier_policies` (`coop_standard`, `chemical_dealer`, `feed_mill`, `fuel_terminal`, `hatchery`, `breeding_stock`); typed by `src/farmbench/catalog/products.ts:106` `InputSupplierPolicySchema` | `InputProduct.supplier_id` joins to `supplier_policies[].id` | — | — | catalog JSON, loaded per run | `source-verified` |
| Per-supplier key | `src/farmbench/engine/reputation.ts:366` `inputSupplierReputationKey(supplierId)` → `input_supplier:<supplierId>` | — | — | written by `recordInputSupplierStanding` (line 390) | `state.reputation.counterparties['input_supplier:<id>']` plus mirrored legacy key | `source-verified` |
| Not a neighbour | `src/farmbench/catalog/data/community/neighbours.json` has 7 neighbour ids and no supplier | — | — | — | — | `source-verified` |

## Trace

- `COUNTERPARTY.inputSupplier` is defined once, as a const key, and `createReputationState`
  iterates `Object.values(COUNTERPARTY)` at scenario construction, so the neutral record is
  a real persisted record on every opening state (`source-verified`).
- Supplier identity is a **catalog** record (`supplier_policies[].id`), not a hard-coded
  display name. `get_input_market` resolves the supplier per product by
  `product.supplier_id` (`src/farmbench/tools/registry/market-input-quote.ts:65`
  `inputMarketQuote`) and echoes `supplierId` on every quote.
- `recordCommunityReputation` writes `neighbour:<id>` (line 444) and is deliberately not
  the supplier authority. The supplier authority is `recordInputSupplierStanding` (line 390),
  documented in `lat.md/community-welfare.md:45` as the single writer.
- State is persisted, not display-only: `assertReputation`
  (`src/farmbench/engine/state/invariants-community.ts:200`) validates every record in
  `state.reputation.counterparties` on `assertStateInvariants`.

## Verdict

**Pass (source-verified).** The key and the catalog records exist and are persisted.
No defect in this stage. The `input_supplier` record is seeded neutral (50) at opening and
is not a neighbour/catalog-only string.
