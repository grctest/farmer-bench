# Stage 2 — Purchase and inventory

**Stage verdict: fully functional.** `order_input` buys catalog-priced acre units
of either biological, debits cash once, schedules next-morning delivery, and a
morning system mints an integer inventory lot. Rejected orders post nothing.
`applySoilAmendment` consumes a matching acre lot when present or pays cash
otherwise; no caller price/quantity is admitted.

## Gate result

| Gate | Result | Basis |
|------|--------|-------|
| Exposed | pass | `order_input` hand-written schema; amendment tool ungated. |
| Reachable | pass | No domain prerequisite; positive cash at opening; supplier `coop_standard` covers `soil_amendment`. |
| Executed | pass | `placeInputOrder` posts once; `deliverDueInputOrders` runs from the market system on morning ticks. |
| Effective | pass | Inventory lot with product id, integer quantity, unit `acre`, book value. |
| Observable and recoverable | pass | `dueDay`/`etaTick` on the order result; `get_inventory`; `pendingInputs` in observation; `INPUT_DELIVERY_LATE` notice. |
| Settled and durable | pass | `prepaid_expenses → cash` at order, `inventory → prepaid_expenses` at delivery; cash recomputed from ledger. |
| Repeatable and economical | pass | Deterministic id `PO-<postings+1>` / `L-<orderId>`; repeat orders create distinct lots. |

## Evidence matrix

| Claim | Source symbol / file | Evidence class |
|-------|----------------------|----------------|
| `order_input` resolves product from catalog, refuses unknown ids, reports `dueDay`/`etaTick` | `tools/registry/inputs.ts#inputsToolEntries` (lines 154–176, 395–418) | source-verified |
| Positive safe-integer quantity, supplier category check, stock/shock rationing, state-derived unit price | `engine/input-market.ts#placeInputOrder` (lines 617–655, 670–849) | source-verified |
| Lead time: `next_morning → 1` day; `weekly_slot → 7`; otherwise 3 | `engine/input-market.ts#placeInputOrder` (lines 655–660) | source-verified |
| Insufficient cash returns `INSUFFICIENT_FUNDS` before any posting | `engine/input-market.ts#placeInputOrder` (lines 840–849) | source-verified |
| One balanced posting `prepaid_expenses`/`cash`; scheduled `input_delivery` with product id, quantity, unit, lot id | `engine/input-market.ts#placeInputOrder` (lines 907–933) | source-verified |
| Morning delivery mints the inventory lot, clears the scheduled row, posts `inventory`/`prepaid_expenses` | `engine/input-market.ts#deliverDueInputOrders` (lines 1050–1134) | source-verified |
| Delivery is wired to the tick | `engine/market-system.ts#createMarketSystem` (line 987) | source-verified |
| Application consumes matching `acre` lots or pays cash; no caller value is trusted | `engine/soil-amendments.ts#consumeAmendmentInventory` (lines 113–155), `#applySoilAmendment` (lines 280–298) | source-verified |
| Cash recomputed from ledger after posting | `engine/soil-amendments.ts#applySoilAmendment` (lines 364–367); `engine/ledger.ts#postLedgerEntry` (line 150) | source-verified |
| No production writer of a treated-seed flag on ordered seed lots | `tools/registry/inputs.ts` (no `seedTreatment`/`treated` writer); only `tests/unit/final-pest-inputs.test.ts:182` sets it | source-verified |

## Complete trace

- **Public tool/action and exact schema.** `order_input`, `inputs` domain,
  phase `M/A/E`, order 51, `inputSchema: inputActionSchema('order_input')`
  (a closed `schemaWithExtraArgs` table). `apply_soil_amendment`,
  `field_work`, phase `M/A/E`, order 24.95, generated schema (see BIO-9).
- **Registration and availability predicate.** Neither tool is a placeholder;
  both are admitted by `isAgentAdmitted`. `order_input` has no domain
  prerequisite; `apply_soil_amendment` has none either. Cash and supplier
  standing are runtime gates inside the handlers, not availability filters.
- **Handler.** `inputsToolEntries` → `placeInputOrder(state, product, supplier,
  quantity, options)`. Supplier is `product.supplier_id` (here
  `coop_standard`); the product is selected from the loaded catalog, so a caller
  cannot invent a price. Early returns (`UNKNOWN_ID`, `VALIDATION_ERROR`,
  `STOCK_OUT`, `INSUFFICIENT_FUNDS`) all return the original state.
- **Engine mutation.** `placeInputOrder` posts one `PO-` ledger entry, appends a
  scheduled `input_delivery` item with `quantity`, `unit`, `inventoryLotId`, and
  recomputes `finance.cashCents` from `accountBalanceCents`. On a morning tick,
  `deliverDueInputOrders` posts `inventory`/`prepaid_expenses`, appends a lot
  with `quantity: order.quantity` and `valueCents: order.amountCents`, removes
  the scheduled row, and emits `INPUT_DELIVERY_LATE` if overdue.
- **Scheduler/Night caller.** `deliverDueInputOrders` is called from
  `createMarketSystem`'s tick body and self-gates on `clock.phase === 'morning'`;
  it is not a Night settlement. Work orders are not involved in buying inputs.
- **Persisted state and invariants.** `ScheduledItemState` kind
  `input_delivery` is checked by `invariants-extra.ts#assertScheduledItems`
  (input-delivery branch at line 793); inventory lots are covered by the
  non-negative/integer money and quantity sweeps in `assertStateInvariants`.
- **Observation / alert.** `order_input` result carries `dueDay`/`etaTick`;
  `buildObservation` publishes `pendingInputs` with due days so an agent does
  not plant before delivery; late arrivals emit a notice.
- **Ledger / NAV settlement.** `prepaid_expenses` is an asset until delivery;
  the inventory lot enters NAV at book value. No double count: the prepaid asset
  is credited away when the inventory lot is debited.
- **Exact source symbols.** `inputs.ts#inputsToolEntries`,
  `input-market.ts#placeInputOrder`, `#deliverDueInputOrders`,
  `market-system.ts#createMarketSystem`, `ledger.ts#postLedgerEntry`.

## Findings

- BIO-5 (Low) — no production writer sets `seedLot.seedTreatment`, so the
  treated-seed *purchase* route is not reachable from the tool surface. The
  generic `order_input` purchase of `seed_treatment` as an acre amendment is
  fully functional and is the supported route. See findings-and-fixes.md.
- BIO-1 (partially) — `MISSING_INVENTORY` is likewise unregistered, but the
  tool never sets `requireInventory`, so it is latent rather than reachable;
  it is folded into the BIO-1 fix.
