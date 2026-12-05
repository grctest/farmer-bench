# 64 Stage 2 — Ordering

Trace: `order_input` / `cancel_input_order` → `placeInputOrder` → scheduled delivery → `deliverDueInputOrders`.

## Evidence matrix

| Item | Evidence | File:symbol |
|---|---|---|
| Tool/schema | `order_input` order 51, `cancel_input_order` 51.2, `relicense_seed` 51.15; phase `M/A/E`, domain `inputs`; schema via `inputActionSchema` = `schemaWithExtraArgs('order_input','inputs', READ_ONLY…)` closed `additionalProperties:false` | `tools/registry/inputs.ts:154-512`, `#inputActionSchema:56` |
| Registration | Single entries in `inputsToolEntries`; assembled into `TOOL_REGISTRY` (duplicate names throw) | `tools/registry.ts#TOOL_REGISTRY:584` |
| Handler | `product|item`, `quantity|qty`, `supplier|supplier_id`, `variety|varietyId|variety_id`, `deliveryDay`, seed-lot keys (`savedSeed,germTested,traitLicensed,germinationPct,vigor,purity,storageCondition,harvestYear`), refuge keys, `supplierStockUnits|supplierStock` (truncated then passed to engine) | `inputs.ts:167-418` |
| Mutation | `placeInputOrder`: safe-integer qty check → category/supplier check → refuge gate → lead days → cap/standing fill → strike draw → shock rationing → macro+shock+standing price → bulk tier (on fulfillable) → saved-seed share → cash check → `PO-######` id (`ledger.postings.length+1`), lot `L-PO-…`, seed lot mint → scheduled `input_delivery` → ledger debit `prepaid_expenses`/credit `cash` → supplier standing +1/+2 once per order (`input_supplier_settled:<id>`) | `engine/input-market.ts#placeInputOrder:578-1004` |
| Night caller | Morning delivery: `createMarketSystem` returns `deliverDueInputOrders(next)` every tick; function itself gates `phase==='morning'` and due ≤ today, posts `inventory` debit/`prepaid_expenses` credit once, removes scheduled item, late notice if past ETA | `engine/market-system.ts:853`; `input-market.ts#deliverDueInputOrders:1029` |
| State | `scheduled[]`, `inventory[]` (+`seedLot`, `specialtyIdentity`), `ledger`, `finance.cashCents=accountBalanceCents('cash')`, `programsState.applications` standing markers | as above |
| Observation | Result `data` carries scheduled item, `etaTick, costCents, unitPriceCents, priceMultiplier, commodityMovePct, priceShockApplied, depositCents, refugeChecked/Compliant, rationingPct, requested/fulfilledQuantity, supplierStockUnits:orderStock, ignoredArgs?`; `pendingInputs` in observation; `INPUT_ETA_REVISED` notice on short fill | `input-market.ts:969-1003`; `inputs.ts:429-471` |
| Ledger/NAV | Prepaid debit at order; inventory debit at delivery (same cents); cancel refunds prepaid less seed fee (below); NAV reads ledger `prepaid_expenses`/`inventory` via scoring pricers | `engine/scoring.ts:611` (source-verified symbol exists) |
| Evidence class | source-verified | — |
| Gate verdict | **Mostly functional, partial on exact-fill predictability** | below |

Cancel: `cancelInputOrder` finds scheduled `input_delivery`, fee =
`seedOrderCancellationFeeCents(amount,true)` for seed SKUs (=10% restocking,
`engine/specialty-contracts.ts#seedOrderCancellationFeeCents:403`), refunds
cash−fee, debits `marketing` fee, credits `prepaid_expenses`, docks supplier
standing −1 once (`input_supplier_cancelled:<id>`), removes schedule, notice
`NOTICE-INPUT-CANCEL-<id>` (`input-market.ts#cancelInputOrder:378`).

Deposit: `seedOrderDepositCents` = max(1, round(cost×0.10)) for seed only,
inside prepaid total, forfeited via the same 10% restocking share on cancel
(`input-market.ts#seedOrderDepositCents:297`). There is no separate deposit
ledger leg — disclosed as `depositForfeitedCents` in cancel data.

## Caller-forged economics check (SS-04 guard)

- Prices: catalog `base_price` only; caller price keys filtered
  (`REJECTED_PRICE_ARG_KEYS`) / attestation keys echoed at validation
  (`runner/tool-validation.ts#CALLER_ATTESTATION_ARG_KEYS`). Variety premium
  is catalog/engine-derived (`catalog/varieties.ts#applyPremiumMultiplier`).
- Stock: handler forwards `supplierStockUnits`, but engine **ignores** it:
  `ignoredArgs=['supplierStockUnits']`, `orderStock` from persisted seam or cap
  (`input-market.ts:658-665,1000-1001`). **SS-04 holds source-verified** — do
  not re-report as open.
- Quantity: positive safe integer enforced in engine; non-integer →
  `VALIDATION_ERROR` with unchanged state.

## Gate verdicts

- **Exposed: Partial — schema parity not fully grep-verifiable.** Closed
  schema is built from `fallbackArgKeysFor(name)` (minified JSON per-tool
  table + COMMON/V3/V6 lists). TS-visible lists do **not** contain
  `refugeAcres, savedSeed, traitLicensed, germTested, supplierStockUnits, qty`;
  whether the JSON per-tool entry admits them could not be verified with the
  permitted tools (grep overflow on 65k-line JSON). Handler reads them;
  if absent from the closed schema, dispatcher rejects before handler.
  Label: **not verifiable here**, not asserted as a defect.
- **Reachable: Pass.** No prerequisite beyond phase M/A/E + catalog product/
  supplier existence (`UNKNOWN_ID` otherwise, non-destructive).
- **Executed: Pass.** Dispatcher normalize (`registry-types.ts#normalizeToolArgKeys`)
  → `validateToolArgs` → handler → engine; synchronous prepaid + schedule mutation.
- **Effective: Partial.** Neutral standing (score 50, default) →
  `inputAvailability` factor 0.8+0.2×0.5=0.9 → fulfillable ≈90% of requested
  whenever qty ≤ cap. Result reports `requestedQuantity/fulfilledQuantity`
  and code `PARTIAL_FILL`, so it is recoverable by re-ordering, but an agent
  ordering exact planting need is systematically ~10% short on early orders.
  Standing rises +1/+2 per settled order (`input-supplier-standing.ts:33`).
- **Observable/recoverable: Pass/Partial.** Distinct codes `UNKNOWN_ID,
  VALIDATION_ERROR, STOCK_OUT, INSUFFICIENT_FUNDS, COD_REQUIRED, PARTIAL_FILL`;
  rejected paths return input `state` unchanged in engine (except stewardship
  fine path in 06, which is a planting path). ETA-revised notice on short fill.
- **Settled/durable: Pass.** One prepaid posting per order; delivery posts
  once (scheduled item removed; duplicate lot id throws in
  `deliverDueInputOrders:1052`); cancel cannot re-refund (item gone → `UNKNOWN_ORDER`).
- **Repeatable: Pass.** Second orders mint new `PO-` ids from ledger length;
  note `PO-` id derives from `ledger.postings.length+1` — unique while ledger
  only appends (source-verified), but fragile if postings are ever compacted.

Findings → **64-M3** (90% neutral fill / quote parity), **64-L1** (schema-key
parity unverifiable in TS lists; verify exported schema in a probe).
