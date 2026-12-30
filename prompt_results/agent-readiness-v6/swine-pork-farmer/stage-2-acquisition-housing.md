# Stage 2 — Acquisition and housing

Audit date 2026-12-28. Evidence classes: `source-verified` (no `runtime-probed`).

## Scope

`buy_livestock` for `swine`, `order_input` for feed/minerals, `create_housing`/`move_herd` where
confinement capacity requires them; catalog head limits, arrival movements, and housing activation.

## Classification

**Partially functional** (source-verified). Acquisition, cap enforcement, starter reserves and the
arrival standstill are real and persisted. Hard-blocking gaps: a newly bought swine herd has no
`avgWeightKg` (so downstream outlet handling differs, see F-04), and the "swine stage roles"
(nursery/sow/finisher) documented in `calibrated-livestock.ts` are not reachable through
`buy_livestock` and have no live caller (see F-02).

## Evidence matrix

Evidence-matrix context — seed: none (static; proposed `--seed 1`), ruleset `realism_v1`,
livestock detail `individual`, opening `standard`, horizon 365 days.
Evidence class for every row: `source-verified`.

| Gate | Public surface + exact schema | Registration / availability | Handler | Engine mutation | Night caller | Persisted state / invariants | Observation / alert | Ledger / NAV | Source symbols |
|---|---|---|---|---|---|---|---|---|---|
| Buy swine | `buy_livestock` provider schema: `species` (union ANIMAL_IDS incl. `swine`), `head` (int >=1), `housing` (`confined`\|`range`), `housingId`, `facilityId`, `lactating`, `lactationDay`, `daysBred`, `speciesId`, `dry_run` | `livestockToolEntries` order 81.1; domain livestock; phase `M/A/E`; no `available` (LIVESTOCK_ONLY_TOOLS does not include it) | `buyLivestock(state,args,context)` | validates `canonicalSpeciesId`, `head` int, `HERD_CAPACITY_CAPS[swine]=100`, optional housing capacity via `checkHousingCapacity`, optional catalog `manure_facilities` (species swine) `design_head_capacity`; computes `purchase_age_days` (swine 180); appends `purchase` movement; seeds 3-day starter feed/water reserve (`PURCHASE_STARTER_RESERVE_DAYS=3`); writes `sowHead=min(MAX_SOW_HEAD, head)` (`MAX_SOW_HEAD=8`, `sowHead <= 8` invariant) | in tool handler | herd row `head`, `valueCents`, `feedReserveKg`, `feedReserveValueCents`, `waterReserveL`, `daysSinceBirth=180`, `movements[...]`; `assertLivestock` validates reserves >=0, sowHead <= 8 | `get_herd_status` shows head, reserves, `movements`, `weightEstimated: true` | debit `livestock` + `inventory` (starter feed) / credit `cash`; catalog `purchase_price_cents_per_head=30000` | `src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`, `#HERD_CAPACITY_CAPS`, `#HERD_MIN_CAPACITY_CAPS`; `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries` |
| Buy feed / minerals | `order_input` provider schema: 427 keys incl. `product`/`productId`, `quantity`, `unit` etc. (generated closed mutation schema) | `inputsToolEntries`; domain inputs; phase `M/A/E` | `order_input` handler | `placeInputOrder` — catalog price, supplier standing, bulk discount, etaTick; delivery on the morning tick | morning delivery tick (`input_delivery` scheduled item) | scheduled delivery rows, `inventory` lot on arrival | `etaDay`/`etaTick` in return; `inputMarketObservation` | debit `inventory` / credit `cash` from quote | `src/farmbench/tools/registry/inputs.ts#inputsToolEntries`; `src/farmbench/engine/input-market.ts#placeInputOrder` |
| Housing | `create_housing` (44-key generated schema), `move_herd` (5-key declared schema: `herd_id`, `housing_id`, `toHousingId`, `paddock_id`, `dry_run`) | `housingToolEntries` order 81.3 (create) / 81.4 (move); phase `M/A/E` | `invokeCreateHousing`, `invokeMoveHerd` | creates `HousingState` (kind, capacityHead, condition), or reassigns `herd.housingId`; `checkHousingCapacity` → `HOUSING_FULL`; paddock fence `FENCE_DOWN` | housing capacity read nightly by `houseCapacity`/`housingOccupancy` | `state.housings`, `herd.housingId` | `get_herd_status` `housing`/capacity; `get_housing_guide` | none for move; create may record structure cost | `src/farmbench/tools/registry/housing.ts#invokeCreateHousing`, `#invokeMoveHerd`; `src/farmbench/engine/housing.ts#checkHousingCapacity` |
| Arrival movement + standstill | consequence of `buy_livestock` | same | `buyLivestock` → `appendHerdMovement({kind:'purchase'})`; `herd.purchaseOnFile` set | `arrivalStandstill(herd.movements, ordinal, herd.purchaseOnFile)` => blocked for `ARRIVAL_STANDSTILL_DAYS=6` | sale gate, movement gate, pick-up gate all call it | `movements` purchase row; `purchaseOnFile` | `get_herd_status` `standstill`; sale refusal `STANDSTILL_BLOCK` + `daysRemaining` | none | `src/farmbench/engine/livestock-husbandry.ts#arrivalStandstill`, `#ARRIVAL_STANDSTILL_DAYS` |
| Bought-in quarantine (optional) | `quarantine_herd` (36-key generated schema incl. `herd_id`, `standstill_days`) | `livestockToolEntries` order 81.12; phase `M/A/E`; `available: state.livestock.length > 0` | `quarantineHerd` | writes `quarantineUntilDay` (`BOUGHT_HERD_QUARANTINE_DAYS=14`, clamp `MAX_BOUGHT_HERD_QUARANTINE_DAYS=90`) | sale gate `QUARANTINE_BLOCK`; `get_herd_status` | `herd.quarantineUntilDay` | refusal `QUARANTINE_BLOCK` with `daysRemaining` | none | `src/farmbench/tools/livestock/registry-livestock-sales.ts#quarantineHerd` |
| Housing activation | `create_housing`/`move_herd` | as above | as above | herd `housingId` becomes the bound structure; `checkHousingCapacity` counts `housingOccupancy` | `herdWelfare` reads `housing.kind`; `overstockingConditionPenalty` on pasture | `housings`, `herd.housingId` | `get_welfare_report` `housingScore` | none | `src/farmbench/engine/livestock-welfare.ts#herdWelfare`; `src/farmbench/engine/housing-grazing.ts#overstockingConditionPenalty` |

## Trace detail

- **Head limits.** `buy_livestock` enforces a species cap of 100
  (`HERD_CAPACITY_CAPS.swine`), a minimum of 1 (`HERD_MIN_CAPACITY_CAPS` has no swine entry), an
  optional bound `housingId` checked through `checkHousingCapacity`, and an optional catalog
  `facilityId` checked against `design_head_capacity` before any ledger entry. The `swine` catalog
  `units` string is `0-100 (0-8 sows)` and the code caps sows at `MAX_SOW_HEAD=8`.
- **Arrival movements.** Every purchase appends a `purchase` movement and sets `purchaseOnFile`.
  `arrivalStandstill` blocks sale and movement for 6 days. Because `certificateForHerd` returns
  `null` once a purchase movement exists with no `certificateId`, the next required step after the
  standstill is `manage_livestock action=movement` (certificate), then the sale gate clears.
- **Housing activation.** A swine purchase defaults to `housing: 'confined'` (or `range`). Passing
  a `housingId` binds the herd to that `HousingState`; without one, the herd carries only the
  `confined`/`range` label and being over capacity is still possible (welfare shows overstocked).
  `create_housing` can add a confinement structure; `move_herd` validates destination capacity.
- **Stage roles are not reachable.** `calibrated-livestock.ts#livestockRoleForHerd`,
  `#resolveLivestockRoleForHerd`, `#housingCapForLivestockRole` and `#baseLivestockSpeciesId` are
  exported but have no live caller in `src/` (only unit tests reference `livestockRoleForHerd`).
  `buy_livestock`'s `species` union is `ANIMAL_IDS` which contains only `swine` (not
  `swine_nursery`/`swine_sow`). Every swine herd therefore runs the collapsed `swine_finish`
  baseline and the 100-head cap. See F-02.
- **Weight is not seeded by the purchase.** For `swine`, `buy_livestock` does not set
  `avgWeightKg` (only `feedlot` gets a purchase weight). The herd carries `daysSinceBirth=180`, so
  the growth curve puts it at ~146 kg, while `get_herd_status` reports the `DEFAULT_CULL_WEIGHT_KG`
  fallback of 100 kg with `weightEstimated: true`. See F-04.

## Not verified

No fixed-seed dispatcher call was made. Runtime purchase → movement certificate → sale sequence is
source-traced only.

