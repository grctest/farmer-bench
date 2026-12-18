# Stage 2 - Acquisition

**Verdict: Fully functional**

The agent can buy canonical `layer`/`broiler` stock (and the accepted aliases), order feed and bedding, see pending deliveries, and is bounded by cash and housing caps. The purchase returns the herd id and starter reserves. One integration defect is recorded: purchased head never joins an existing poultry programme (CHK-04).

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| `buy_livestock` is registered once, phase `M/A/E`, with a typed schema (`species`, `head`, `housing`, `housingId`, `lactating`, `lactationDay`, `daysBred`) | source-verified | `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries` (order 81.1) |
| Species aliases resolve (`hen`/`layers` -> `layer`; `chicken`/`meat_chicken` -> `broiler`) | source-verified | `src/farmbench/engine/calibrated-livestock.ts` alias map (lines 143-155), consumed by `src/farmbench/tools/livestock/registry-livestock-sales.ts#canonicalSpeciesId` |
| Species cap is enforced first, then structure headroom | source-verified | `#buyLivestock` (`HERD_CAPACITY_CAPS`: layer 1500, broiler 2500; `src/farmbench/engine/housing.ts#checkHousingCapacity`) |
| Minimum flock sizes are enforced on the buy path | source-verified | `HERD_MIN_CAPACITY_CAPS`: broiler 300; `BATCH_BELOW_MINIMUM` |
| Each purchase adds a three-day starter feed and water reserve; feed is charged at nominal value and booked to inventory | source-verified | `#buyLivestock` (`PURCHASE_STARTER_RESERVE_DAYS = 3`, `NOMINAL_FEED_VALUE_CENTS_PER_KG`) |
| The result returns `herdId`, `speciesId`, `head`, `costCents`, `starterFeedKg`, `starterFeedCostCents`, `starterWaterL`, `totalCostCents`, `pricePerHead`, `housing`, `ageDays`, `lactationDay` | source-verified | `#buyLivestock` return payload |
| A bought layer starts at point of lay (age = 126) and a bought broiler at day 0 | source-verified | `#buyLivestock` (`curveMaturityDays` from `SPECIES_GROWTH_CURVES`) |
| `order_input` is registered once, phase `M/A/E`, with a hand-written action schema; delivery is next morning and visible as `pendingInputs` | source-verified | `src/farmbench/tools/registry/inputs.ts#inputsToolEntries` (order 51); `src/farmbench/engine/observe-views.ts#pendingInputs` (via `lat.md/tools.md#Observations`) |
| Feed (`layer-ration` 38c/kg, `broiler-starter/grower/finisher`) and bedding (`straw-bedding`) are catalog products | source-verified | `src/farmbench/catalog/data/products/feed.json`, `.../bedding.json` |
| Purchased head does **not** enter `poultryCycle` batches | source-verified (defect) | `#buyLivestock` never writes `poultryCycle`; only `manage_poultry action=register` and `#placeChicks` do |

## Trace

| Trace element | Detail |
|---|---|
| Public tool / action / schema | `buy_livestock` - species union of catalog animals minus bees; `head` integer >= 1; `housing` `confined|range`; optional `housingId`. `order_input` - `inputActionSchema('order_input')` (product/item, quantity/qty, supplier, variety, ...). |
| Registration / availability predicate | `buy_livestock` has no `available` predicate and no `prerequisite`; visible every `M/A/E` phase (no herd needed). `order_input` likewise always visible in `M/A/E`. |
| Handler | `buyLivestock` (`src/farmbench/tools/livestock/registry-livestock-sales.ts`), `order_input` invoke in `inputs.ts`. |
| Engine mutation | `buyLivestock` appends or merges a `HerdState`, appends a `purchase` movement, writes a genetics record per head, allocates a monotonic herd id from `extendedSystems.herdIdHighWater`, and posts the ledger. `order_input` schedules an `input_delivery`. |
| Scheduler / Night caller | Input delivery is settled by the morning delivery tick (`scheduledInputEta` / `inputDeliveryEtaTick`, `src/farmbench/engine/input-market.ts`); the livestock tick consumes reserves afterwards. |
| Persisted state and invariants | `FarmState.livestock`, `HerdState.feedReserveKg/feedReserveValueCents/waterReserveL`, `extendedSystems.herdIdHighWater`, `genetics.records`; `assertLivestock` and the herd-id uniqueness invariant run after the commit. |
| Observation / alert | Herd appears in `get_herd_status` and the observation; `pendingInputs` lists paid-but-undelivered orders with due day. |
| Ledger / NAV settlement | Debit `livestock` (animal cost), debit `inventory` (starter feed), credit `cash` (`totalCostCents`). Feed reserve value is counted in the feed NAV bucket (`src/farmbench/engine/scoring.ts`, line 777), so the inventory debit is not double-counted. |
| Evidence class | **source-verified**; no purchase was executed at runtime. |

## Acquisition arithmetic (source-derived, not runtime)

- Layer: 350c/head catalog price + 3 days of feed (0.11 kg/head/day x 3 x 38c = 12.54c/head) + water. A 60-head purchase is ~21,752c.
- Broiler: 400c/head, minimum 300 head (~120,000c + feed), capped at 2,500.
- Housing: buying without a structure is bounded by the species cap (1,500 layers / 2,500 broilers); a bound structure adds its own headroom check. `range` housing is allowed and affects health/fox exposure.

## Findings touching this stage

- **CHK-04 (High)** - `buy_livestock` does not enroll purchased head into the poultry cycle; on a registered layer flock the extra birds consume feed but contribute no egg units. See [findings-and-fixes.md](findings-and-fixes.md).
