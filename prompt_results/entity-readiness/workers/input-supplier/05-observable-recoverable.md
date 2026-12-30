# Stage 5 — Reputation consequences

## Scope

Verify `recordCommunityReputation` (`neighbour:<id>`), `recordWelfareReputation`
(processor), `recordViolationReputation` (regulator) or `landlordReputationKey`
(lease → `landlordId`) record the right key and that a later interaction reads the
updated standing.

## Evidence matrix

| Writer | Key written | Reads it later? | Evidence |
|---|---|---|---|
| `recordCommunityReputation` (`reputation.ts:444`) | `neighbour:<id>` | `get_community`, `get_reputation` neighbour branch, `buildObservation.reputation` | `source-verified` |
| `recordWelfareReputation` (`reputation.ts:421`) | `processor` / `processor:<id>` via `recordProcessorStanding` | processor pricing and reputation read | `source-verified` |
| `recordViolationReputation` (`reputation.ts:262`) | `regulator` | `regulatorStandingView` (`reputation.ts:492`), buyer compliance factor | `source-verified` |
| `landlordReputationKey` (`reputation.ts:161`) | named `landlordId` | lease pricing, `get_reputation` | `source-verified` |
| `recordInputSupplierStanding` (`reputation.ts:390`) | `input_supplier:<id>` **and** `input_supplier` | `getInputSupplierReputationScore` (line 372) and both quote paths | `source-verified` |
| `withSupplierSettlementStanding` (`input-supplier-standing.ts:19`) | marker `input_supplier_settled:<orderId>` in `state.programsState.applications` | once per order id | `source-verified` |

## Supplier consequence chain

1. `order_input` → `placeInputOrder` → `withSupplierSettlementStanding` →
   `recordInputSupplierStanding` → `adjustReputation` writes the supplier key. The
   response returns `supplierStandingKey`, `supplierStandingScore`,
   `supplierStandingPriceMultiplier`, `supplierStandingDelta`.
2. The next `get_input_market` quote reads `getInputSupplierReputationScore` and
   applies the updated multiplier and availability.
3. The next `order_input` does the same (`input-market.ts:686-689`) and prices the
   order at the new multiplier.
4. Cancel docks −1 via the same authority (`input-market.ts:453-478`).
5. `buildObservation` (`observe.ts:5582`, tail built in `observe-views.ts:8099`)
   exposes every `state.reputation.counterparties` record with `score` and `band`,
   so the seeded `input_supplier` record (and per-id records once written) is visible.

## Finding

- **INS-02 (Medium)** — `recordInputSupplierStanding` writes **both** the per-id key and
  the shared `input_supplier` key with the same delta. Because a new supplier seeds its
  baseline from the shared key, a supplier's first order inherits every other supplier's
  accumulated activity. `getInputSupplierReputationScore` then prefers the per-id key,
  so the shared key is a second, cross-contaminating write. `source-verified`.

## Verdict

**Partially functional.** Consequence wiring is present and the later read consumes the
persisted standing, but the dual-key write double-counts cross-supplier activity
(INS-02).
