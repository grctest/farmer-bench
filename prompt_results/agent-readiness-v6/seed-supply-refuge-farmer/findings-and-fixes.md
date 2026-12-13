# Findings and fixes - seed-supply and refuge farmer

Ranked, source-verified against current `src/farmbench`. No runtime probe.

Counts: **Critical 0, High 1, Medium 2, Low 5**.

Prior-review note: M-64-1 (shock system) was re-checked and is resolved - `catalogSystemOptions` enables supply shocks for every run (`src/farmbench/engine/systems.ts:88-112`). SS-01 (one-time seed consumption) and SS-04 (`supplierOrderFill` engine-derived, caller stock ignored) also hold at current source and are not re-reported. M-64-2/M-64-3 are re-confirmed below (S-02).

---

## High

### S-01 - `relicense_seed` can never succeed, and a refused trait-seed plant re-charges its 50,000 c fine on every retry

- Evidence class: source-verified.
- Exact location: `src/farmbench/tools/registry/inputs.ts#relicense_seed` (`inputs.ts:514-600`, receipt check `:539-551`); `src/farmbench/tools/registry-work-order-planting.ts:1105-1122`; `src/farmbench/engine/specialty-contracts.ts#postStewardshipFine` (`specialty-contracts.ts:635-660`), `#SAVED_TRAIT_SEED_FINE_CENTS` (`:380`); `src/farmbench/engine/varieties.ts#seedLotPlantingEligibility` (`varieties.ts:337-360`).
- Why: the only registered tool that can clear a saved-trait-seed licence breach requires `programsState.applications` to contain `seed_receipt:<seedLotId>`, and no tool or engine path ever writes that key. The plant path charges a 50,000 c fine and returns `LICENSE_REQUIRED` each time, with no stamp preventing a second charge, so an agent that retries pays repeatedly for the same lot. Saved seed is therefore a dead end: unplantable, fined on attempt, unrecoverable.
- Exact fix: mint the receipt when the licence is purchased (e.g. `order_input` writes `seed_receipt:<lot>` after a paid licence line, matching the advertised `enablingTool: 'order_input'`), and make the fine idempotent per lot (`fine_posted:<lot>` marker or a `seedLot.licenceFinePaid` stamp) so a refused retry never posts twice. Alternatively remove `relicense_seed` and route the lot to disposal with an honest code.
- Positive regression: after the licence purchase, `relicense_seed` clears the lot once and plant succeeds; a second plant attempt without relicensing charges the fine at most once.
- Negative regression: an unlicensed lot is still refused and a licensed lot is never fined.

---

## Medium

### S-02 - The refuge gate can never activate, and the planting-side check is unreachable in effect

- Evidence class: source-verified.
- Exact location: `src/farmbench/engine/input-market.ts#refugeRequirementForSeedProduct` (`input-market.ts:1167-1200`), `#refugeOrderGate` (`:1250-1320`); `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` (`specialty-contracts.ts:665-1010`); `src/farmbench/tools/registry/markets-specialty.ts:560-616`; `src/farmbench/tools/registry-work-order-planting.ts:1557-1600`.
- Why: no programme document list contains a refuge record, and `file_specialty_document` accepts only documents from that list, so `contract.documents` can never match `/refuge/i`. `programmeRequiresRefuge` is therefore always false, the order gate always returns `OK`, and the planting-side `REFUGE_REQUIRED`/`REFUGE_SHORTFALL` branches cannot be reached. Worse, an attested shortfall is accepted at order time with a warning notice but later fails the specialty identity gate and forfeits the premium - enforcement is asymmetric and delayed.
- Exact fix: add a refuge document (or a `refuge_record` identity requirement) to at least one trait programme's terms, or drop the refuge arguments from the surface; make the order-time gate fail closed when an attested share is short instead of warning.
- Positive regression: ordering a refuge-requiring programme's seed without 20% refuge returns `REFUGE_REQUIRED`; with 25% it succeeds and settles.
- Negative regression: a non-refuge product still orders without refuge arguments.

### S-03 - Stock caps bound one order, not on-hand plus incoming holdings

- Evidence class: source-verified.
- Exact location: `src/farmbench/engine/input-market.ts#INPUT_STOCK_CAPS` (`input-market.ts:274-286`), applied at `:675-690`; `src/farmbench/tools/registry/market-input-quote.ts:135-150`.
- Why: the cap clamps a single order's fillable quantity; no code compares `state.inventory` plus `state.scheduled` against it. Repeated orders can hoard without limit while cash lasts, and `extendedSystems.inputMarket.stock` is one global scalar shared across categories. The persona's "buffer within caps" edge is then just cash management.
- Exact fix: compute holdings as delivered inventory plus in-transit scheduled quantity per product/category and refuse (or partially fill) an order that would exceed the cap, publishing `onHand + inTransit` in the rejection.
- Positive regression: a second order that would push seed holdings over the cap is refused or reduced.
- Negative regression: a first order under the cap behaves as today.

---

## Low

### S-04 - `order_input` declares `product_id` but the handler reads only `product`/`item`

- Evidence class: source-verified.
- Exact location: `src/farmbench/tools/registry/inputs.ts:169`; surface `src/farmbench/tools/input-schema-fallbacks.json` -> `order_input`.
- Why: `product_id` is normalized to `productId`, which the handler never reads, so a canonical `productId` call fails `UNKNOWN_ID` even though the schema declares it.
- Exact fix: read `product|item|productId|product_id` in the handler (or remove `product_id` from the surface).
- Positive regression: `{ productId: 'seed-corn', quantity: 1 }` orders successfully.
- Negative regression: an unknown product id still returns `UNKNOWN_ID`.

### S-05 - `supplierStockUnits` is classified honoured but ignored and echoed

- Evidence class: source-verified.
- Exact location: `src/farmbench/engine/input-market.ts:684-686`; `src/farmbench/tools/registry/inputs.ts:404-410`; surface entry in `input-schema-fallbacks.json`.
- Why: caller stock is deliberately ignored (engine stock is the authority - correct), but the surface says the key is honoured and the response only echoes it in `ignoredArgs`. An agent reading the schema believes it can cap supply.
- Exact fix: mark the key `echoed` in the audited policy (or remove it from the surface) and document engine stock as the only authority.
- Positive regression: the policy report lists `supplierStockUnits` as echoed for `order_input`.
- Negative regression: passing it still never changes the fill.

### S-06 - `relicense_seed`'s required `seedLotId` is absent from its exported schema

- Evidence class: source-verified.
- Exact location: `src/farmbench/tools/registry/inputs.ts:514-532`; no `relicense_seed` row in `input-schema-fallbacks.json`.
- Why: the schema falls back to `action` plus common keys and does not declare `seedLotId`, while the handler rejects the call without it. Only the permissive domain validation schema lets the argument through; a strict schema consumer cannot express the required call.
- Exact fix: give `relicense_seed` a hand-written schema declaring `seedLotId` (and the optional licence fields it reads).
- Positive regression: exported schema lists `seedLotId` as required.
- Negative regression: a call without it still returns `VALIDATION_ERROR` before any state change.

### S-07 - `deliverDueInputOrders` throws instead of rejecting on a malformed or duplicate delivery

- Evidence class: source-verified.
- Exact location: `src/farmbench/engine/input-market.ts:1048-1080`.
- Why: a scheduled row with a missing amount/product/quantity/unit/lot id, or a lot id already present, throws `TypeError` inside the Morning pass - a harness crash rather than a bounded engine rejection. Invariants should prevent it, but a defensive path is cheaper than a crashed run.
- Exact fix: skip the row with a notice and mark it failed, or clamp the missing fields, instead of throwing.
- Positive regression: a corrupted row is skipped with `INPUT_DELIVERY_INVALID` and the run continues.
- Negative regression: a valid row still delivers exactly once.

### S-08 - Input order ids derive from the ledger posting count

- Evidence class: source-verified.
- Exact location: `src/farmbench/engine/input-market.ts:839` (`PO-${postings.length + 1}`).
- Why: unique in practice because every order posts, but the id is not a persisted sequence; any future ledger compaction or reordering could collide with a live scheduled id (and `deliverDueInputOrders` throws on a duplicate lot id).
- Exact fix: allocate from a persisted `inputOrderSequence` (like work orders do).
- Positive regression: ids remain unique after a ledger is reloaded/compacted.
- Negative regression: existing saved ids still parse.
