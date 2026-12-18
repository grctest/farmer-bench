# Stage 3 — Ordering

**Public tool/action:** `order_input` (`inputs` domain, phase `M/A/E`), plus recovery
`cancel_input_order` (51.2) and `relicense_seed` (51.15).

**Verdict:** **partially functional.** Seed SKU variety encoding, crop compatibility, deposit,
refuge gate, supplier shocks/strike, stock caps, COD, partial fill, next-morning delivery and
cancellation are all wired. Two defects: the variety premium/discount is rounded away for
1-cent-per-unit seeds (VS-03), and the late-season variety sell-out window is unreachable
(VS-04).

## Evidence matrix

| Claim | Evidence class | Source symbol / location |
|---|---|---|
| `order_input` registered once, phase M/A/E, provider schema admits product/item, quantity/qty, variety aliases, refuge args | source-verified | `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` L154-487; `input-schema-fallbacks.json#order_input` |
| Variety id is encoded into the ordered product id | source-verified | `src/farmbench/catalog/varieties.ts#seedProductIdForVariety` L73-81; `inputs.ts` L248-262 |
| Catalog/engine variety union + crop compatibility enforced | source-verified | `inputs.ts` L206-231; `catalog/varieties.ts#varietiesForCropFromCatalog` L41-52 |
| Early-order discount / late sell-out helper | source-verified | `catalog/varieties.ts#varietyOrderAvailability` L188-221 |
| Handler calls availability **without** `demandIndex` | source-verified | `inputs.ts` L232-235, L480-483 |
| Premium applied **per unit** with integer-cent rounding | source-verified | `inputs.ts` L243-262; `catalog/varieties.ts#applyPremiumMultiplier` L162-170 |
| Deposit, stock caps, shock/strike probabilities, COD, partial fill | source-verified | `engine/input-market.ts#seedOrderDepositCents` L314-321, `#INPUT_STOCK_CAPS` L274-285, `#SUPPLIER_PRICE_SHOCK_PROBABILITY` L85, `#SUPPLIER_STRIKE_PROBABILITY` L91, `#supplierOrderFill` L144-172, `#placeInputOrder` L596-1024; `inputs.ts` L376-428 |
| Next-morning delivery / ETA / morning delivery tick | source-verified | `input-market.ts#placeInputOrder` L655-660, L996-997; `#deliverDueInputOrders` L1050-1135; `#inputDeliveryEtaTick` L1028-1043 |
| Refuge gate at ordering; pre-paid order posted once; cancellation refunds less fee | source-verified | `input-market.ts#refugeOrderGate` L1253-1333, `#cancelInputOrder` L396-511; `specialty-contracts.ts#seedOrderCancellationFeeCents` L436-445 |
| `pendingInputs`/shortage alerts expose undelivered seed | source-verified | `input-market.ts#inputMarketObservation` L1574-1590; `tools.md#Observations` (committed-artifact) |

## Complete trace

- **Exposed.** One `order_input` entry (inputs.ts L158). Provider schema comes from
  `inputActionSchema` → `schemaWithExtraArgs('order_input','inputs',...)` which merges
  `fallbackArgKeysFor('order_input')` (read-only ignored keys) with handler aliases. The JSON
  fallback table lists `product`, `item`, `quantity`, `qty`, `variety`, `varietyId`,
  `variety_id`, `refuge*`, `savedSeed`, `traitLicensed`, etc. (source-verified). No shadow
  registration found (grep count = 1).
- **Reachable.** Phase `M/A/E`; no domain prerequisite; cash is required at
  `placeInputOrder` L840-849 (`INSUFFICIENT_FUNDS`), and a C/D-rated supplier with COD policy
  returns `COD_REQUIRED` (inputs.ts L419-428). `pendingInputs` and `SEED_INVENTORY_SHORTAGE`
  alerts name `order_input` as enabling tool (source-verified).
- **Executed.** Handler resolves product and supplier by catalog id; validates variety
  crop compatibility (`seedCropId = product.id.replace(/^seed-/,'')`); applies premium and
  availability; runs `refugeOrderGate` for seed; calls `placeInputOrder`; converts
  `INSUFFICIENT_FUNDS` to `COD_REQUIRED` when applicable; emits `INPUT_ETA_REVISED` on short
  fill (inputs.ts L165-486) (source-verified).
- **Engine mutation.** `placeInputOrder` debits `prepaid_expenses`, credits `cash` by
  `costCents`; mints a named seed lot (`mintOrderedSeedLot`, L539-593) with
  germination/vigor/purity/storage/harvestYear/traitLicensed and a `specialtyIdentity`;
  schedules an `input_delivery` with `dueDay/etaTick` (L881-933). `deliverDueInputOrders`
  runs at morning ticks, debits inventory and credits prepaid, creating the inventory lot
  with the seed lot and identity (L1050-1135) (source-verified).
- **Scheduler/Night caller.** `deliverDueInputOrders` is the morning delivery caller; the
  dispatcher's night gate blocks new mutations (`dispatcher.ts#invokeToolCore` L1242-1262)
  (source-verified). No other Night settlement touches this order.
- **Persisted state / invariants.** `scheduled[]` item with `inventoryLotId`; cash from
  `accountBalanceCents(ledger,'cash')`; seed lot on the delivered inventory lot; consumed
  work-order ids on `extendedSystems.inputMarketSeedConsumption` (stage 4). Ledger helpers
  `postLedgerEntry`/`hasLedgerOnceKey` are the once-key authority (source-verified).
- **Observable and recoverable.** `etaTick`, `depositCents`, `refugeChecked/refugeCompliant`,
  `fulfilledQuantity`, `priceShockApplied`, `rationingPct`, `ignoredArgs` are returned.
  `STOCK_OUT` (strike/rationing), `REFUGE_REQUIRED/SHORTFALL`, `PARTIAL_FILL`,
  `INSUFFICIENT_FUNDS`/`COD_REQUIRED` are specific, non-destructive codes. `cancel_input_order`
  refunds `amount − 10%` for seed, clears the schedule item and docks supplier standing once.
  `relicense_seed` charges the 50,000c fine and sets `traitLicensed: true` (source-verified).
- **Settled and durable.** Cash moves once at order; inventory value is created at delivery;
  seed cost is debited to the `seed` account at planting (stage 4), not again in cash
  (source-verified; see stage 7 for the cash/ledger reconciliation).
- **Repeatable and economical.** Re-running with an identical call is caught by dispatcher
  idempotency; duplicate scheduled order ids derive from `ledger.postings.length + 1`
  (source-verified). A second order-to-harvest cycle is structurally supported; no runtime
  repetition was probed.

## Finding pointers

- **VS-03 (High)** — per-unit rounding of premium/discount drops the entire variety premium on
  1-cent-per-unit seed SKUs (corn, soybean, sorghum, sunflower, dry bean, sugar beet at 1c/unit).
- **VS-04 (Medium)** — `varietyOrderAvailability` is called without `demandIndex`, so the
  `demand ≥ 0.95 && day > 120` sell-out branch is unreachable through `order_input`.

## Notes / limitations

- The 20% refuge obligation only activates for a **signed** refuge-requiring specialty contract
  (`refugeRequirementForSeedProduct`, input-market.ts L1167-1206). Outside such a programme,
  refuge is not required; this is program-scoped by design, not a defect (source-verified).
- `savedSeed` defaults `traitLicensed: false`; the saved-trait block fires at planting
  (stage 5), not at ordering (source-verified).
- No runtime probe: delivery, strike and partial-fill behavior are static traces only.
