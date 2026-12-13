# Stage 2 - Acquisition and housing

Tools: `buy_livestock` (swine), `order_input` (feed/minerals),
`create_housing`, `move_herd`, `quarantine_herd`, `get_herd_status`.

## Evidence matrix

| Gate | Result | Tool / action | Schema and registration | Handler | Engine mutation | Scheduler / Night | Persisted state / invariants | Observation | Ledger / NAV | Source symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | Pass | `buy_livestock` | one entry, domain `livestock`, phase `M/A/E`; hand-written schema admits `species`, `head`, `housing`, `housingId`, `lactating`, `lactationDay`, `daysBred` | `buyLivestock` | herd create/merge, starter feed+water reserve, purchase movement | Night reads herd | `assertLivestock` (sow cap, heads), movement cap | `get_herd_status` | debit `livestock` + `inventory`, credit `cash` | `src/farmbench/tools/livestock/livestock.ts:106`; `registry-livestock-sales.ts#buyLivestock` | source-verified |
| Exposed | Pass | `order_input` | one entry, domain `inputs` | input order handler | books a supplier order, not herd state | delivery later | inventory lot on delivery | order status | cash/inventory on delivery | `src/farmbench/tools/registry/inputs.ts:158` | source-verified |
| Exposed | Pass | `create_housing`, `move_herd` | one entry each in `housing.ts` | housing handlers | structure + herd `housingId` | occupancy read by tick | housing occupancy map | `get_herd_status` capacity | capital cost posted | `src/farmbench/tools/registry/housing.ts:1095,1108` | source-verified |
| Reachable | Pass | swine purchase | catalog `swine` row: `units 0-100 (0-8 sows)`, `purchase_price_cents_per_head 30000`, `purchase_age_days 180`, `daily_feed_kg_per_head 2.5`, feed list | `buyLivestock` | - | - | - | - | - | `src/farmbench/catalog/data/animals/animals.json:96-113` | source-verified |
| Reachable | Pass | caps | `HERD_CAPACITY_CAPS.swine = 100` (buy side) mirrors `HERD_HOUSING_CAPS.swine = 100` (engine) | `buyLivestock` / `checkHousingCapacity` | refusal before mutation | - | `divergentHerdCapacitySpecies` build assertion | - | no ledger on refusal | `registry-livestock-sales.ts#HERD_CAPACITY_CAPS`; `src/farmbench/engine/livestock-constants.ts#HERD_HOUSING_CAPS` | source-verified |
| Executed | Pass | purchase | species price from catalog, starter reserve = 3 days x daily feed/water | `buyLivestock` | posts balanced entry then herd | - | `HOUSING_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS` before mutation | failure data names `borrow_operating_line` | exact integer cents | `registry-livestock-sales.ts:2010-2075` | source-verified |
| Effective | Partial | sow role | `sowHead = min(MAX_SOW_HEAD, head)` persisted on every swine purchase | `buyLivestock` | invariant bounds it | - | `assertLivestock` checks 0..8 | never published as an effect | - | `registry-livestock-sales.ts:1981-1982`; `invariants-livestock.ts:365-368` | source-verified; finding SW-03 |
| Effective | Pass | housing | `checkHousingCapacity` refuses an overflowing structure; catalog facility design capacity also checked | `buyLivestock` | no head added on refusal | - | `HOUSING_FULL` | code + capacity data | - | `src/farmbench/engine/housing.ts#checkHousingCapacity`; `registry-livestock-sales.ts:2078-2112` | source-verified |
| Observable | Pass | arrival state | purchase movement appended; quarantine tool can set a bounded window | `buyLivestock`, `quarantineHerd` | `premisesId` set, movement recorded | standstill read at sale gate each tick | `HERD_MOVEMENT_CAP` 256 keeps earliest purchase row | sale-gate rejection names days remaining | - | `src/farmbench/engine/livestock-movements.ts#HERD_MOVEMENT_CAP`; `livestock-husbandry.ts#arrivalStandstill` | source-verified |
| Recoverable | Pass | over-capacity / no cash | refusal leaves herd, cash and notices unchanged; enabling tool named | - | - | - | - | - | - | `registry-livestock-sales.ts:2065-2075` | source-verified |

## Trace notes

- A swine purchase creates the herd with `daysSinceBirth = 180` from the
  catalog `purchase_age_days` (`registry-livestock-sales.ts:2014-2034`), so the
  animal is already past the 120-day `daysToMarket` curve. `avgWeightKg` is
  deliberately **not** seeded for swine (`purchaseWeightKg` exists only for
  feedlot, line 2011), so the pen starts unweighed; see Stage 6 for the
  weighed-pen gate on carcass delivery.
- The catalog's `housing: "confinement"` string is descriptive; the herd's
  housing mode is the `housing` argument (`confined` default / `range`) plus an
  optional bound structure (`registry-livestock-sales.ts:2078-2100`).
- `quarantine_herd` is a separate paid-in-consequence action
  (`BOUGHT_HERD_QUARANTINE_DAYS = 14`, capped at 90); purchase itself only
  starts the 6-day arrival standstill (`ARRIVAL_STANDSTILL_DAYS`, read by the
  sale gate). No quarantine is auto-applied at purchase.
- Nothing in this stage was executed; all rows are source reads.
