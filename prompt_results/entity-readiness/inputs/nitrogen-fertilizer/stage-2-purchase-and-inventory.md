# Stage 2 — Purchase and inventory (`fertilizer-n`)

Persona: seed `1` (declared), `realism_v1`, canonical `standard` opening,
365-day horizon. Runtime not re-probed. All claims **source-verified**.

**Stage result: fully functional.**

## Evidence matrix

| Gate | Status | Evidence (exact symbol) | Class |
|---|---|---|---|
| E Exposed | pass | `order_input` (inputs.ts:154-488), phase `M/A/E`; `cancel_input_order` (:489-499); catalog product + supplier resolved from `context.catalog` | source-verified |
| R Reachable | pass | Cash gate in `placeInputOrder` (:840-849) uses `state.finance.cashCents`, never a caller balance; COD rating is persisted (`programsState.applications`) | source-verified |
| X Executed | pass | `placeInputOrder` posts one balanced `prepaid_expenses` debit / `cash` credit (:921-933) and schedules `kind:'input_delivery'` (:907-920); `deliverDueInputOrders` (:1050-1135) runs on morning ticks | source-verified |
| F Effective | pass | Morning delivery appends an inventory lot with integer `quantity`, `unit:'lb'`, `productId:'fertilizer-n'` (:1101-1115); quantity validated as positive safe integer (:617-623) | source-verified |
| O Observable | pass | `get_input_market` (quotes, stock, ETA, shocks), `get_inventory`, `inputMarketObservation` (in-transit cents, late notices), `INPUT_ETA_REVISED` notice | source-verified |
| S Settled | pass | `postLedgerEntry` (ledger.ts:150-204) enforces debit=credit and optional onceKey; `runTick` calls `assertStateInvariants` (tick.ts:83-119); `assertFinance`/`assertLedger` in invariants.ts:127+; NAV inventory bucket (scoring.ts:771) | source-verified |
| P Repeatable | pass | Duplicate delivery throws (`input delivery inventory lot already exists`, :1073-1077); `cancelInputOrder` refunds full non-seed total (:396-511); forward `deliveryDay` supported (:883-906) | source-verified |

## Complete trace

- **Public tool/action + schema:** `order_input` (`inputs.ts:158`, description
  "Order a catalog-priced input for next-morning delivery … inventory arrives on
  the morning delivery tick, so do not plant before that day"). Schema via
  `inputActionSchema` = `schemaWithExtraArgs` over the fallback/action keys.
- **Registration / availability:** one `order_input` entry at order 51;
  `availableToolsForState` admits it in M/A/E (no availability predicate).
- **Handler:** `inputs.ts:165-486` resolves product and supplier from the
  catalog, reads `product`/`item`, `quantity`/`qty`, optional
  `deliveryDay|delivery_day|deliverDay`, and calls `placeInputOrder`. Caller
  price keys are rejected at the schema boundary, not trusted.
- **Engine mutation:** `placeInputOrder` computes quote from catalog base price
  plus state-derived index/shock/standing/bulk terms (:662-839), checks cash
  (:840), marks one ledger posting, and pushes a scheduled delivery with
  `etaTick`. `deliverDueInputOrders` converts prepaid to inventory on the due
  morning, with a late-notice path.
- **Scheduler/Night caller:** `engine/market-system.ts:987` calls
  `deliverDueInputOrders` on the morning system pass (feed into `runTick`).
- **Persisted state / invariants:** `state.scheduled[]` and `state.inventory[]`;
  `assertScheduledItems`, `assertNonNegative`, `assertFinance`, `assertLedger`
  in `assertStateInvariants` (invariants.ts:127-186).
- **Observation / alert:** `get_inventory`, `get_input_market`,
  `inputMarketObservation`, `INPUT_DELIVERY_LATE`, `INPUT_ETA_REVISED`,
  `INPUT_ORDER_CANCELLED` notices.
- **Ledger / NAV settlement:** debit `prepaid_expenses` / credit `cash` at order;
  debit `inventory` / credit `prepaid_expenses` at delivery; `finance.cashCents`
  recomputed from `accountBalanceCents(ledger,'cash')`.
- **Exact source symbols:** `engine/input-market.ts#placeInputOrder`,
  `#deliverDueInputOrders`, `#cancelInputOrder`, `#inputDeliveryEtaTick`,
  `#inputOrdersInTransitCents`; `engine/ledger.ts#postLedgerEntry`.

## Notes

- Lead time is supplier-driven (`next_morning` → 1 day, `weekly_slot` → 7, else
  3; :655-660), not caller-forged. Explicit future `deliveryDay` rolls over year
  boundary correctly.
- Rejections (`STOCK_OUT`, `INSUFFICIENT_FUNDS`, `VALIDATION_ERROR`,
  `COD_REQUIRED`) return the untouched `state` — non-destructive.
