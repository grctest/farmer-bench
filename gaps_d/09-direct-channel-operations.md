# Gap 09 — Direct-channel farm operations (market day, CSA, standing orders)

**Priority: P2** · Kind: commerce depth

Direct sales exist as a *pricing model*: CSA/food-hub/direct premiums, capacity caps, labor
charges, and standing adjustments (`lat.md/marketing-channels.md` §Direct channels). What is
missing is the *operational program* behind those sales — the weekly box planning, market-day
logistics, and restaurant standing orders that consume real farmer time and create
recurring, hard commitments against spot sales. Verified absent: no `marketStall`/`stallFee`/
`csaBox`/`boxPack`/`restaurantAccount`/`standingOrder` handlers in `src/`.

## What exists today (do not rebuild)

- Direct/CSA/food-hub premium pricing with capacity remaining, labor cost, standing deltas
  (`lat.md/marketing-channels.md` §Direct channels).
- Postharvest wash/pack, cooling, grading lines with daily capacity and energy
  (`lat.md/crop-operations.md` §Specialty post-harvest and protected cultivation).
- Value-added processing with shelf life and expiry haircuts
  (`lat.md/crop-operations.md` §Value-added processing).
- Grain-side delivery windows with missed-window penalties
  (`lat.md/events-markets.md` §Markets and prices — `applyDeliveryWindowMisses`), truck
  slots and haul booking (`lat.md/scheduler.md` §Capacity,
  `lat.md/marketing-channels.md` §Elevator and freight).
- Agritourism offerings with seasonal gates and headcount caps
  (`lat.md/enterprise-economics.md` §Diversified enterprises).
- Community standing and counterparty reputation
  (`lat.md/community-welfare.md` §Community standing, §Counterparty reputation).
- Marketing plans and forecast submissions (`lat.md/marketing-channels.md` §Marketing plans).

## What is missing

1. **Market-day logistics.** Stall/booth booking with fees, load-out windows, and permit
   checks; no scheduling conflict between harvest day and market day; no no-show cost.
2. **CSA share management.** Share inventory (week slots sold vs remaining), weekly box
   planning from *actual* graded inventory, substitution rules when a crop fails, missed
   pickup waste, member communications — today CSA is just a price premium on a sale.
3. **Restaurant/wholesale standing orders.** Recurring delivery commitments (e.g. "every
   Tuesday: 20 kg salad mix + 10 dozen eggs") with quality specs, fill-rate consequences,
   and the opportunity cost of committing product to standing orders vs spot/premium
   channels. Forward contracts exist for grain (`lat.md/marketing-channels.md` §Forward
   contracts and collections) but not for fresh goods.
4. **Fresh delivery routes.** Multi-stop route cost/time for direct deliveries (truck slots
   exist for grain hauling only); cold-chain during delivery (dairy tank pattern exists —
   `lat.md/livestock.md` §Dairy and processing).
5. **Direct-channel label/brand obligations.** Retail-ready labels for value-added/direct
   goods (adjacent to the food-safety label gap in
   [06-food-safety-plans-and-recall.md](06-food-safety-plans-and-recall.md)).

## Why this matters for agentic evaluation

- **Recurring commitments vs opportunism**: standing orders and CSA slots lock future
  product into known prices; the agent must decide how much of the harvest to pre-commit
  versus chase spot premiums — a portfolio problem over perishable inventory with shelf life
  (`lat.md/crop-operations.md` §Value-added processing).
- **Perishability-driven scheduling**: boxes must be packed from lots before they age; this
  couples harvest timing, postharvest capacity, and sales windows into one plan.
- **Reputation feedback**: fill-rate failures on standing orders can dock counterparty
  reputation (`lat.md/community-welfare.md` §Counterparty reputation), making service
  quality scoreable beside NAV.

## Implementation sketch

- **State**: optional `directOperations` seam: stall bookings (day, fee, status), CSA
  shares (slots sold, pickup day), standing orders (buyer, items, weekday, spec, fill
  history), route records. Canonically omitted when absent
  (`lat.md/design-decisions.md` §Realism behind data presence).
- **Night pass**: `advanceDirectOperationsNight` — booking fees post, missed windows post
  (reuse `applyDeliveryWindowMisses` semantics), standing-order due checks issue notices,
  fill-rate updates reputation.
- **Tools**: `book_market_stall`, `plan_csa_boxes`, `set_standing_order`,
  `record_direct_delivery`, `get_direct_status` — registered beside the market-channels
  tools (`lat.md/tool-catalog.md` §Markets and logistics), dry-run eligible if added to
  `DRY_RUN_DOMAINS` (`lat.md/tool-domains.md` §Dry run).
- **Settlement**: sales reuse `directSalePriceCents`/`directPremiumPct` and post through the
  ledger; route costs priced like freight (`lat.md/marketing-channels.md` §Elevator and
  freight).
- **Coupling**: box planning consumes graded inventory lots FIFO; shelf-life haircut from
  value-added applies to held boxes; wash/pack capacity gates packing throughput
  (`lat.md/crop-operations.md` §Specialty post-harvest).
- **Catalog**: stall fee bands, share sizes, route cost curves — sourced/provisional
  (`lat.md/catalog-domains.md` §Registers).

## Lat.md anchors to reuse

| Anchor | Why |
|---|---|
| `lat.md/marketing-channels.md` §Direct channels | Pricing engine the operations sit on |
| `lat.md/marketing-channels.md` §Forward contracts and collections | Commitment/shortfall pattern for standing orders |
| `lat.md/crop-operations.md` §Specialty post-harvest | Wash/pack capacity that boxes draw on |
| `lat.md/crop-operations.md` §Value-added processing | Shelf life that constrains box planning |
| `lat.md/events-markets.md` §Markets and prices | Delivery-window miss penalty pattern |
| `lat.md/community-welfare.md` §Counterparty reputation | Where fill-rate failures cost |

**Absence check**: `rg '(marketStall|stallFee|csaBox|boxPack|restaurantAccount|standingOrder)' src/*.ts` → no hits; direct channels remain price-premium-only.
