# 02 — Acquisition

## Scope

`buy_livestock` for `dairy_cow` / `beef_cow_calf` / `feedlot`, `order_input` for
feed/additives/minerals/bedding, `manage_forage` `schedule`/`test`/`budget`/`status`,
`manage_pasture` `assign`/`status`, and housing capacity; trace purchase age
defaults, starter reserves, delivery, work-order activation, and cash.

## Stage verdict

**Partially functional (source-verified).** Herd purchase, input ordering, forage
budgeting and pasture assignment all exist, are gated and settle through the ledger.
The openness is in *cattle-only economics* (COW-01: no fixed-seed 365-day budget)
and in the lack of a cattle purchase-age default path that is distinguishable from
the generic species clamp (see trace).

## Evidence matrix

| Gate | Action | Registration → availability | Handler / engine | Ledger / state | Evidence |
|---|---|---|---|---|---|
| Exposed | `buy_livestock` | `livestockToolEntries` (`src/farmbench/tools/livestock/livestock.ts:145`); `available: state.livestock.length > 0` is **not** set on `buy_livestock` (buy before herd is allowed) | `buyLivestock` (`registry-livestock.ts:3539`) for `dairy_cow`, `buyLivestock` (`registry-livestock-sales.ts:1943`) for `beef_cow_calf`/`feedlot` | `state.livestock` + `cash debited` via ledger | source-verified |
| Reachable | housing cap | `HERD_HOUSING_CAPS` (`livestock-constants.ts`) + `checkHousingCapacity` | `buyLivestock` capacity check | capacity invariant | source-verified |
| Reachable | restock species | `canonicalSpeciesId` alias map; `bees` redirected to `manage_bees` | `buyLivestock` | `USE_APIARY_TOOL` code | source-verified |
| Executed | `order_input` | `inputsToolEntries` (`src/farmbench/tools/registry/inputs.ts:158`) | catalog-priced purchase; `dueDay`/`etaTick` next-morning delivery | cash debit + inventory lot/arrival | source-verified |
| Executed | `manage_forage` `schedule`/`test`/`budget`/`status` | `forageToolEntries` (`registry-work-order-forage.ts:41`; cases at :70, :243, :254, :279) | work order + `testForageLot` (`forage.ts`) + `advanceForageNight` | `inventory` lot `testedRfv`, `valueCentsPerKg`; work order | source-verified |
| Executed | `manage_pasture assign`/`status` | `fieldWorkToolEntries` (`field-work.ts:1659`; cases at :1677, :1691) | herd `paddockId`/housing assign | `HerdState.housingId`/`paddockId` | source-verified |
| Effective | starter reserve + cash | `buy_livestock` description: three-day starter feed reserve at nominal feed value + starter water | purchase mutation writes `feedReserveKg`/`feedReserveValueCents` | ledger debit | source-verified |
| Settled | work-order activation | `maybeActivateCropWorkOrder` / `activateManualWorkOrder` | forage harvest activation | `work_orders` state | source-verified |

## Trace detail

- **Age defaults:** for `dairy_cow` the purchase path reads `lactating`,
  `lactationDay` (`numberArg(input,'lactationDay', NaN)`) in
  `buyLivestock` (`registry-livestock.ts:3554-3556`); the sales path uses the
  species catalog / `herd.avgWeightKg` baseline (`DEFAULT_CULL_WEIGHT_KG` in
  `livestock-breeding.ts`) for unweighed stock. `beef_cow_calf` / `feedlot` do not
  expose an explicit `daysBred`/age argument beyond the schema (the `daysBred`
  optional is on `buy_livestock`).
- **Starter reserves:** purchase prepends a 3-day feed reserve charged at nominal
  feed value (30 c/kg from `NOMINAL_FEED_VALUE_CENTS_PER_KG` in
  `livestock-reserves.ts`) plus starter water. This is state, not a caller label.
- **Delivery:** `order_input` prices from the catalog and returns `dueDay`/`etaTick`;
  direct feeding before delivery is rejected (`NEEDS_INPUT_DELIVERY`, documented in
  `tool-catalog.md`).
- **Forage:** `manage_forage` `test` charges `FORAGE_TEST_COST_CENTS` (4500) and
  stamps `resultDay = clock + FORAGE_TEST_TURNAROUND_DAYS` (3); `advanceForageNight`
  resolves seeded RFV into the lot's `valueCentsPerKg`. `budget` and `status` are
  read-only.
- **Housing capacity:** `HERD_HOUSING_CAPS` (dairy 40, beef cow 40, feedlot 60) is
  the denominator for the welfare space score and the purchase cap; the cap is
  duplicated in the buy-side registry to avoid an engine→tools cycle.
- **Cash / ledger:** all purchases post through `postLedgerEntry` (cash debit plus
  asset credit for livestock); there is no caller-supplied price on `buy_livestock`.
- **Work-order activation:** `schedule` returns a work order plus `enablingTool:
  'activate_work_order'` when resource binding is deferred, so the agent can see
  the next step.

## Gaps

- No cattle-only 365-day acquisition → payback budget exists (COW-01).
- `buy_livestock` for `beef_cow_calf`/`feedlot` has no explicit starter-age
  argument beyond the shared `daysBred`; the age default is the species baseline,
  not caller-controlled (acceptable, but means the agent cannot set a target
  weaning age at acquisition).

