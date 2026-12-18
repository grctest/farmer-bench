# Stage 2 - Acquisition and housing: buying swine and putting them in a pen

**Persona:** swine / pork farmer
**Fixed evidence setup:** seed `42` · ruleset `realism_v1` · opening `standard` · horizon `365` days
**Runtime:** not re-probed. Evidence classes below.

## Evidence matrix

| # | Claim | Evidence class | Source |
| --- | --- | --- | --- |
| 2.1 | `buy_livestock` is registered once at order 81.1, phase `M/A/E`, with no `available` predicate and no livestock prerequisite, so it is callable from the standard opening (which has a layer herd but no swine). | source-verified | `src/farmbench/tools/livestock/livestock.ts:103-150` |
| 2.2 | Declared schema: `species` (catalog animal ids except bees), `head` (integer ≥ 1), `housing` (`confined|range`), `housingId`, `lactating`, `lactationDay`, `daysBred`. | source-verified | `src/farmbench/tools/livestock/livestock.ts:112-147` |
| 2.3 | The swine catalog row advertises `units` "0-100 (0-8 sows)", `purchase_price_cents_per_head` 30000, `purchase_age_days` 180, feed [cattle-grain, soy-meal, fodder-roots, mineral-mix], 2.5 kg feed and 8 L water per head-day, products [pork, piglet, manure]. | source-verified | `src/farmbench/catalog/data/animals/animals.json:96-113` |
| 2.4 | Buy-side cap is `HERD_CAPACITY_CAPS.swine = 100`; exceeding it returns `HOUSING_CAP_EXCEEDED` before any ledger or state mutation. A bound housing adds its own `checkHousingCapacity` on top. | source-verified | `src/farmbench/tools/livestock/registry-livestock-sales.ts:1636-1645, 1870-1916` |
| 2.5 | Every swine purchase stamps `sowHead = min(MAX_SOW_HEAD (=8), head)`; a caller `sows` argument is listed in `ignoredPurchaseArgs`. | source-verified | `src/farmbench/tools/livestock/registry-livestock-sales.ts:1930-1946`; `src/farmbench/engine/livestock-constants.ts:20` |
| 2.6 | Purchase price is the catalog price (`30,000` c/head) plus a 3-day starter feed reserve at nominal value and starter water; insufficient cash returns `INSUFFICIENT_FUNDS` with `borrow_operating_line`. | source-verified | `src/farmbench/tools/livestock/registry-livestock-sales.ts:1990-2036, 1660` |
| 2.7 | Purchase is booked `livestock`/`inventory` debit against `cash` credit, and a `purchase` movement is appended with no certificate id. | source-verified | `src/farmbench/tools/livestock/registry-livestock-sales.ts:2131-2148, 2251-2262` |
| 2.8 | `create_housing` (order 81.3) accepts `freerange|pasture|confinement|freestall|brooder|pen`, capacity and condition; it validates the housing but posts no cash or ledger entry. | source-verified | `src/farmbench/tools/registry/housing.ts:1089-1101, 258-407` |
| 2.9 | `move_herd` (order 81.4) enforces housing headroom (`HOUSING_FULL`) and paddock fence state; housing occupancy is checked by `assertHousingInvariants` on every validated tick. | source-verified | `src/farmbench/tools/registry/housing.ts:1102-1113`; `src/farmbench/engine/housing.ts:727-796` |
| 2.10 | Feed and minerals are bought through `order_input`; all four swine ration components exist as catalog feed SKUs from `coop_standard` (fodder-roots is explicitly buyable "so the swine component set is satisfiable from the catalog"). | source-verified | `src/farmbench/catalog/data/products/feed.json:20-83`; `lat.md/tool-catalog.md:80-82` |
| 2.11 | A bought herd is under a 6-day arrival standstill before any movement/sale paperwork can be issued. | source-verified | `src/farmbench/engine/livestock-husbandry.ts:1363, 1378-1427` |

## Per-stage trace

- **Tool / schema:** `buy_livestock` (81.1), `create_housing` (81.3), `move_herd` (81.4),
  `order_input` (inputs group).
- **Registration / availability:** all four are in the registry once; `buy_livestock` is not
  livestock-domain-gated, while the housing tools are in the livestock group; `order_input`
  is phase `M/A/E`.
- **Handler:** `buyLivestock`; `invokeCreateHousing`; `invokeMoveHerd`; input-market order path.
- **Engine mutation:** herd append/merge with reserves and book value; housing array append;
  herd `housingId`; inventory delivery for inputs.
- **Scheduler / Night caller:** the Night livestock tick consumes reserves and ages the herd;
  input deliveries are scheduled items settled by the input-market system.
- **Persisted state / invariants:** `state.livestock`, `state.housings`, `state.inventory`,
  `state.ledger`, `finance.cashCents`; `assertHousingInvariants` (via `assertLivestock`) and
  cash/ledger equality.
- **Observation / alert:** `get_herd_status`, `get_livestock_movements`, pending-input view.
- **Ledger / NAV:** purchase posts a balanced entry; the herd is a NAV asset at `valueCents`;
  starter feed is booked to inventory rather than minted.
- **Source symbols:** `buyLivestock` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:1812`),
  `HERD_CAPACITY_CAPS` (1636), `invokeCreateHousing` (`src/farmbench/tools/registry/housing.ts:258`).
- **Evidence class:** source-verified.

## Stage result

Acquisition and housing are **fully functional** on the exposed path: caps are enforced before
mutation, price and starter feed come from the catalog, and a housing move is capacity-checked.
Two structural notes carried to later stages: (a) `purchase_age_days` 180 is past the swine
curve's 120-day market age, so bought pigs start at the 140 kg cap with no growth headroom
(SW-12); (b) every purchase is stamped as a sow herd (SW-05).
