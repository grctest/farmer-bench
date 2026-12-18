# Findings and fixes

**Audit header:** seed `1` (declared, not executed) · ruleset `realism_v1` · opening `standard` · horizon 365 days / 1,460 ticks · source-only audit, no dispatcher probe.

Every finding below is **source-verified** in the current checkout unless it says
otherwise. No runtime result is claimed. Regression scenarios are proposed test
designs, not executed tests.

| ID | Severity | Stage | One-line summary |
| --- | --- | --- | --- |
| AS-01 | Critical | 5 | `retire_enterprise target=apiary` makes pollination contracts invalid |
| AS-02 | High | 5 | `retire_enterprise target=livestock` abandons linked value (known F15-02) |
| AS-03 | High | 5 | Removing the last herd hides the only raw-product outlets |
| AS-04 | Critical | 5 | `sell_land` leaves field references behind |
| AS-05 | Critical | 5 | `fire_worker` leaves the fired hand bound as operator |
| AS-06 | High | 5 | `terminate_lease` stops rent but keeps the land |
| AS-07 | Medium | 4 | Acquired fields never get zones or grid truth |
| AS-08 | Medium | 1–2 | No bootstrap lever for a first apiary or a lease |
| AS-09 | Medium | 1 / 7 | Unknown `planId` silently returns the latest plan |
| AS-10 | Medium | 1 | Missing plan amounts default to zero and file |
| AS-11 | Medium | 5 | No voluntary abandonment of a healthy crop |
| AS-12 | Low | 5 | Wrong code for an already-terminated companion |
| AS-13 | Low | 6 | Carry-over tool schemas omit `workOrderId` |
| AS-14 | Low | 6 | `advance_one_day` is grouped under labor |

---

## AS-01 — Critical: apiary retirement corrupts pollination contracts

**Where:** `src/farmbench/tools/registry/diversification.ts#retire_enterprise`
(apiary branch, lines ~685–705).

**Evidence (source-verified):** the branch returns

```ts
apiary: [],
apiarySeams: [],
apiaryContracts: (state.apiaryContracts ?? []).map((contract) => ({
  ...contract,
  status: 'settled' as const,
  fulfilledColonies: 0,
})),
```

`src/farmbench/engine/state/invariants-livestock.ts#assertApiaryContracts`
( invoked from `src/farmbench/engine/state/invariants.ts#assertStateInvariants`,
line 165) requires a settled contract to carry a safe-integer
`settlementCents` equal to `feeCentsPerHive * fulfilledColonies * feeFactor`
(delivery) or `feeCentsPerHive * colonyIds.length * 0.25` (booking), plus a
valid `settlementKind`. An accepted contract has neither field by invariant; a
historical settled contract already has real values, and the map overwrites its
`fulfilledColonies` with 0. Both cases throw at the next Night close. The
booking deposit is also never reversed.

**Impact:** a `HARNESS_ERROR` on the next validated tick after retiring an apiary
that ever had a contract; the run is non-rankable. Money posted as a deposit is
left in limbo.

**Exact fix:** move the apiary branch into
`src/farmbench/engine/bees.ts` as `retireApiaryEnterprise(state, clock)`:
1. For every `accepted` contract, reconcile it through the same helper used on
   colony loss (`reconcileApiaryContractsAfterColonyLoss`), which sets
   `settlementKind`, `fulfilledColonies` and the recomputed `settlementCents`,
   and posts/refunds the deposit behind `pollinationDepositRefundOnceKey`.
2. Never rewrite a contract already `settled`; leave history untouched.
3. Clear colonies and seams only after settlement; keep
   `apiaryColonyHighWater`.
Alternatively refuse retirement while an accepted contract exists, returning
`CONTRACT_REVIEW_REQUIRED` with `enablingTool: 'manage_bees action=cancel_contract'`.

**Positive regression:** establish a colony, accept a pollination contract
(deposit posted), then `retire_enterprise target=apiary`, advance to the Night
close, and assert (a) no invariant throw, (b) the contract is settled with
recomputable `settlementCents`, (c) the deposit is reversed exactly once, (d) a
second retirement returns `NOT_FOUND`.

**Negative regression:** retiring an apiary with no contracts still returns
`OK`/`retired: n` and changes nothing else; a settled historical contract keeps
its original `fulfilledColonies` and `settlementCents` byte-for-byte.

---

## AS-02 — High: livestock retirement abandons linked value (known F15-02)

**Where:** `src/farmbench/tools/registry/diversification.ts#retire_enterprise`
(livestock branch, lines ~672–684).

**Evidence (source-verified):** the branch returns `{ ...state, livestock: [] }`
after counting herds with `head > 0`. There is no sale, no write-off ledger entry,
no care/task cleanup, no processor-pickup cancellation and no handling of product
lots. This re-verifies the previously reported F15-02 in current source.

**Impact:** herd book value silently disappears from NAV (a direct equity loss
with no receipt), scheduled milking/processing pickups can dangle, and remaining
product inventory is handled separately by AS-03.

**Exact fix:** add `settleLivestockRetirement(state, clock)` in
`src/farmbench/engine/livestock-value.ts` (or `livestock-processing.ts`) that for
each herd:
- removes head/value through `removeHeadAndValue` and posts a balanced
  `cash`/`livestock` (sale) or `losses`/`livestock` (write-off) entry;
- cancels or completes herd-bound work orders through the scheduler helpers;
- clears care ledgers, health episodes and processor pickups for those herds;
- updates housing occupancy (derived, so simply removing the herd suffices) and
  leaves `herdIdHighWater` monotonic.

**Positive regression:** start with layers carrying accrued egg units, retire
the livestock enterprise, and assert one balanced write-off/sale entry, zero
herds, zero housing occupancy, no scheduled pickup naming the retired herd, and
a valid state at the next Night close.

**Negative regression:** retiring with no herd still returns `NOT_FOUND`; with
two herds the retired count is 2 and each herd posts exactly once (no double
settlement on retry).

---

## AS-03 — High: the last herd removal hides the only raw-product outlets

**Where:** `src/farmbench/tools/registry.ts#availableToolsForState`
(`LIVESTOCK_ONLY_TOOLS`, lines ~1041–1051 and 1074–1077); handler
`src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`.

**Evidence (source-verified):** `sell_product` and `send_to_processing` are in
`LIVESTOCK_ONLY_TOOLS` and are admitted only when `hasDomain(state,'livestock')`
is true, with a special case for processed/value-added inventory. `hasDomain`
depends on `state.livestock.length > 0` (`active-domains.ts#activeDomains`).
A herd record is removed when its head reaches zero
(`registry-livestock-sales.ts`, lines ~1461–1466). Raw milk, eggs and wool lots
are neither `processed_*` nor listed by any market channel
(`catalog/data/markets/markets.json` contains no milk or egg channel), so after
the last herd leaves they have no sale outlet at all.

**Impact:** permanent unsaleable inventory after any full livestock exit (via
`sell`, `retire_enterprise` or death), plus loss of the processor queue.

**Exact fix:** stop gating `sell_product` on the livestock domain. In
`availableToolsForState`, admit it when processed/value-added inventory **or**
any livestock-product lot exists (`state.inventory.some(lot =>
LIVESTOCK_PRODUCT_IDS.has(lot.productId) && lot.quantity > 0)`), and let the
handler return a clean `UNKNOWN_PRODUCT`/`NO_LOTS` otherwise. Keep
`send_to_processing` herd-gated because it needs live animals.

**Positive regression:** remove all herds while a milk lot remains; assert
`sell_product` is still advertised and sells the lot at the catalog quote.

**Negative regression:** with no livestock products and no processed inventory
`sell_product` stays hidden (or returns a clean domain rejection), and a farm
with a herd sees no change.

---

## AS-04 — Critical: `sell_land` leaves references to removed fields

**Where:** `src/farmbench/tools/registry/leases.ts#sell_land` (field removal at
lines ~1262–1267).

**Evidence (source-verified):** the handler removes the parcel row and every
field with that `parcelId`, but keeps `workOrders`, `extendedSystems.landEnterprises`,
pasture/paddock assignments, ponds and housing records. Two invariants reject the
result at the next Night close:
- `src/farmbench/engine/state/invariants.ts#assertWorkOrders` (line ~928)
  throws for **any** work order whose `fieldId` is absent, including completed
  orders that released their machine/operator but kept `fieldId`.
- `src/farmbench/engine/state/invariants-extra.ts#assertLandEnterpriseState`
  throws when an enrollment names a missing field.
`tell_land`'s only crop guard is a growing annual stand, so a harvested or
fallow field with history is sellable and corrupts the run.

**Impact:** `HARNESS_ERROR` at the next validated tick after selling any parcel
that has ever had field work or carries an active land enterprise.

**Exact fix:** in `sell_land`, call a new
`src/farmbench/engine/parcel-transfers.ts#releaseParcelReferences(state, parcelId, clock)`
before removing the parcel. It must:
1. terminate each active land enterprise through
   `landEnterprises.ts#terminateLandEnterprise` (clawback posted);
2. cancel live work orders on those fields through `cancelWorkOrder`;
3. handle terminal work orders explicitly — either keep a retired-field
   tombstone in `state.fields` (preferred for provenance) or move the terminal
   rows to a retired-orders archive and delete them from `state.workOrders`;
4. release pasture/paddock, pond and housing references, refusing with
   `PRECONDITION_FAILED` and an `enablingTool` if any remain.
At minimum, guard the sale and return a domain refusal instead of corrupting state.

**Positive regression:** lease a parcel, plant and complete one work order, harvest,
then sell the parcel; assert the sale returns `OK`, no invariant throws at the
Night close, and the land enterprise (if any) is terminated with its clawback
posted.

**Negative regression:** selling an unworked parcel still succeeds; selling a
parcel with a growing crop is still refused with `CROP_STAND_BLOCKS_SALE`.

---

## AS-05 — Critical: `fire_worker` leaves an invalid operator binding

**Where:** `src/farmbench/tools/registry/labor.ts#fire_worker` (lines
~1045–1112); `src/farmbench/engine/state/invariants.ts#assertWorkOrders`
(lines ~943–952); `src/farmbench/engine/scheduler/index.ts` (operator pause at
~938–961).

**Evidence (source-verified):** `fire_worker` sets `employed: false` and leaves
`operatorId` on any work order untouched. The scheduler later pauses an order
whose hand is no longer qualified via `pauseWorkOrder(order,'operator',...)`,
and an operator pause deliberately keeps `operatorId`
(`scheduler/work-orders.ts#pauseWorkOrder`, lines ~825–833). `assertWorkOrders`
then throws because a non-owner operator must be an **employed** worker. The
Night carry-over releases operators only from orders that are already paused
before dispatch, so it does not save this case.

**Impact:** `HARNESS_ERROR` at the Night close after firing a hand who holds a
live order.

**Exact fix:** in `fire_worker`, before marking the worker unemployed, sweep
`state.workOrders`:
- for every order with `operatorId === workerId`, call `pauseWorkOrder` with kind
  `operator` and reason `worker terminated`, then set `operatorId: null` (or
  requeue with `queueWorkOrder`);
- clear the worker from `extendedSystems.standingDuties`/`sprayStandingDuties`
  assignee lists (or mark the duty inactive);
- keep the final-paycheck behaviour.
The post-condition is the same one `assertWorkOrders` enforces.

**Positive regression:** bind an active order to a hired hand, fire the hand,
advance to the Night close; assert no throw, the order is paused with
`enablingTool` reassignment, and the final paycheck is payable once.

**Negative regression:** firing an unbound worker leaves all orders unchanged;
firing the owner is still refused.

---

## AS-06 — High: `terminate_lease` stops rent but keeps the land

**Where:** `src/farmbench/tools/registry/leases.ts#terminate_lease` (lines
~2028–2115); `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight`
(skips terminated agreements at ~404).

**Evidence (source-verified):** the handler marks the agreement terminated and
filters notice markers/scheduled rows, but never removes the field or the
`land.parcels` row. `leaseRentNight` skips terminated agreements, so rent stops.
`assertLand` has no lease-liveness check. `create_lease` refuses any parcel
already in `land.parcels` (`ALREADY_HELD`), so the parcel can never be re-leased.

**Impact:** the agent keeps a fully farmable field rent-free for the rest of the
run, and permanently locks the parcel. This is an economic exploit, not just a
bookkeeping error.

**Exact fix:** on termination, either (a) require a separate
`release_lease_land` that removes the field and parcel (after the same reference
cleanup as AS-04), or (b) perform it atomically in `terminate_lease`: refuse if a
live crop or non-terminal work order exists (`PRECONDITION_FAILED` with
`enablingTool: harvest_field|terminate_crop|cancel_work_order`), otherwise remove
the field and parcel and post the advisory settlement. Clearing the `ALREADY_HELD`
lock is mandatory.

**Positive regression:** terminate a leased parcel with no live crop; assert the
field and parcel are released, rent stops, and `create_lease` can re-lease the
same parcel.

**Negative regression:** terminating a lease with a growing crop is refused with an
enabling tool; terminating the owner's started lease still refuses (`UNKNOWN_LEASE`
for owned parcels or a specific reason).

---

## AS-07 — Medium: acquired fields never get zones or grid truth

**Where:** `src/farmbench/tools/registry/leases.ts#create_lease` (~480–513) and
`#buy_land` (~919–995); `src/farmbench/tools/registry/land-auctions.ts`
(~486–540, 635); `src/farmbench/engine/spatial/grid-tick.ts#gridTickEnabled`
(606–610) and `#applyGridTickToState` (1599–1602); sole `gridRef` producer
`src/farmbench/engine/scenario.ts` (~428).

**Evidence (source-verified):** every opening field gets `buildOpeningStripZonesForField`
+ `attachRealismZonesToField` + a `gridRef`. Every post-opening field producer
appends a bare field with soil only. `applyGridTickToState` skips fields without
both `gridRef` and `zones`. `define_management_zones`
(`advanced-systems.ts`, order 115) can add zones, but nothing can add a
`gridRef` after opening.

**Impact:** the sole realism mode is silently not applied to acquired land: no
per-cell water/ET/GDD/nutrient truth, no closed grid quality into NAV, no zoned
operations until zones are manually defined (and even then no grid).

**Exact fix:** introduce one
`src/farmbench/engine/field-materialization.ts#materializeFieldForParcel(state, parcel, acres)`
used by `create_lease`, `buy_land` and the land-auction sale path, which builds
the same zones/zoneSoils/zoneHistories/microclimate/gridRef as the opening (via
`buildOpeningStripZonesForField`, `attachRealismZonesToField`,
`buildGridRefForField`). Alternatively register a public
`configure_field_realism` tool as the enabling path and advertise it in the
lease/purchase result.

**Positive regression:** create a lease, then `get_grid_status` lists a `gridRef`
for the new field and a phase tick advances its grid entry; zone-scoped
`plant_field` accepts a zone id from `get_zone_detail`.

**Negative regression:** the canonical opening hash is unchanged, and a field
created by a legacy path without a gridRef is still skipped without throwing.

---

## AS-08 — Medium: no bootstrap lever for a first apiary or a lease

**Where:** `src/farmbench/engine/profit-opportunities.ts` (`bees` availability
lines ~561–562; bootstrap entries ~227–249; relevance cases ~865–870).

**Evidence (source-verified):** `opportunityAvailable('bees')` returns
`state.apiary.length > 0`, so the first apiary can never appear as a lever;
there is no `bootstrap_apiary` row. `bootstrap_land` advertises `buy_land` only;
no lever names `create_lease`. `RELEVANCE_CASE_IDS` has no cases for either.

**Impact:** the adaptive farmer reading `get_profit_levers` is never pointed at
the two cheapest pivots (establish bees, lease land), even though both tools are
reachable. Discovery is a prerequisite for intentional switching.

**Exact fix:** add `bootstrap_apiary` (`tool: 'manage_bees'`, requires cash) and
`bootstrap_lease` (`tool: 'create_lease'`, requires cash and an unheld catalog
parcel) to `PROFIT_OPPORTUNITIES`; add matching `opportunityAvailable` cases
(cash > 0; for the apiary also `state.apiary.length === 0`) and
`opportunityRelevance` cases; extend `RELEVANCE_CASE_IDS`. Keep `bees` for the
post-establishment state.

**Positive regression:** a fresh standard opening's `get_profit_levers` includes
both bootstrap levers; after establishing a colony, `bootstrap_apiary` no longer
appears and `bees` does.

**Negative regression:** with zero cash neither lever is advertised; existing
lever ids and order are unchanged.

---

## AS-09 — Medium: unknown `planId` returns the latest plan

**Where:** `src/farmbench/tools/registry/farm-plan.ts#get_farm_plan_variance`
(lines ~71–86).

**Evidence (source-verified):** the handler computes
`plans.find(...) ?? latestFarmPlan(state)`. A typo or stale id therefore returns
another plan's numbers with `data.plan` silently different from the request.

**Impact:** misleading financial readout; an agent can act on the wrong plan's
variance.

**Exact fix:** only fall back when no id was supplied:

```ts
const plan = requested === ''
  ? latestFarmPlan(state)
  : plans.find((entry) => entry.id === requested);
if (plan === undefined) return { state, code: 'NOT_FOUND', data: { planId: requested } };
```

**Positive regression:** a bogus id returns `NOT_FOUND` with the requested id and
no plan payload.

**Negative regression:** omitting the id still returns the latest plan and its
variance.

---

## AS-10 — Medium: missing plan amounts default to zero

**Where:** `src/farmbench/tools/registry/farm-plan.ts#record_farm_plan`
(lines ~39–49).

**Evidence (source-verified):** `numberArg(input,'plannedRevenueCents',0)` and
its siblings make an empty call file a valid all-zero plan. The engine accepts
zero because it only checks safe integer ≥ 0. The year is then occupied and a
second non-amend filing is refused.

**Impact:** a malformed native call silently succeeds and locks the year's plan.

**Exact fix:** add `record_farm_plan` to `REQUIRED_TOOL_ARGS` in
`src/farmbench/tools/registry.ts` with one group per money field, and in the
handler read them with a `NaN` default and return `VALIDATION_ERROR` naming the
missing field. Explicit zeros remain valid.

**Positive regression:** an empty `record_farm_plan` call returns
`VALIDATION_ERROR`, and `get_farm_plan_status` still shows no plan.

**Negative regression:** an explicit zero plan and a normal plan both file and
can be amended.

---

## AS-11 — Medium: no voluntary abandonment of a healthy crop

**Where:** `src/farmbench/tools/registry-work-orders.ts#createTerminateWorkOrder`
(lines ~2602–2648) and `#createZonedTerminateWorkOrder` (~245–346);
`src/farmbench/tools/registry/field-work.ts#terminate_crop` (order 15.2).

**Evidence (source-verified):** both whole-field and zoned paths refuse a healthy
non-cover stand with `NOT_A_COVER` ("termination requires a failed stand or a
bankable cover crop"). The alternative is to leave the stand unharvested, which
writes unharvested history markers that penalize the next season
(`field-history.ts#unharvestedCarryoverFitnessFactor`).

**Impact:** the "re-scope away from a failing but not failed line" pivot has no
priced exit; the agent is pushed into a next-season penalty or must keep farming
a losing crop.

**Exact fix:** add an explicit `abandon: true` (or `reason: 'abandon'`) branch to
`terminate_crop`/`createTerminateWorkOrder` that:
- requires a confirmation argument;
- clears the stand without banking a cover N credit;
- records a deliberate abandonment marker in field history (distinct from a
  silent unharvested year) and posts the stand write-off to `losses`;
- keeps the existing cover/failed behaviour unchanged.
The zoned path applies the same rule per selected zone.

**Positive regression:** a healthy stand can be abandoned, the ledger shows one
write-off, the field becomes plantable, and the next-season fitness factor
reports the explicit abandonment reason.

**Negative regression:** without `abandon` a healthy stand is still refused with
`NOT_A_COVER`; a cover crop still banks its N credit.

---

## AS-12 — Low: wrong code for an already-terminated companion

**Where:** `src/farmbench/tools/registry/intercropping.ts#terminate_intercrop`
(lines ~95–130).

**Evidence (source-verified):** the handler selects a companion only when
`field.intercrop !== undefined && terminatedYearIndex === undefined`. If it is
already terminated and no terminate-cover order is bound, it returns
`ENABLING_TOOL_REQUIRED` with `terminate_crop`/`start_work_order` hints, although
there is nothing left to terminate. The engine's own `terminateIntercrop` would
return `PRECONDITION_FAILED`.

**Impact:** misleading recovery hint; an agent wastes rounds.

**Exact fix:** before the bound-order fallback, if `field.intercrop?.terminatedYearIndex !== undefined`,
return `{ state, code: 'ALREADY_TERMINATED', data: { fieldId, enablingTool: 'get_intercrop_status' } }`
(register the code if needed).

**Positive regression:** a second terminate returns `ALREADY_TERMINATED` and
`get_intercrop_status` shows the terminated record.

**Negative regression:** an active companion still terminates and banks its N
credit.

---

## AS-13 — Low: carry-over schemas omit `workOrderId`

**Where:** `src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS`
(no `workOrderId`/`work_order_id`); `src/farmbench/tools/registry/scheduler.ts`
`get_work_order_resume` (order 43) and `resume_work_order` (order 45).

**Evidence (source-verified):** both handlers read
`stringArgAny(input,'workOrderId','work_order_id','id','orderId')`, but neither
tool has a per-tool key entry or hand-written schema, so the generated provider
schema is COMMON-only and rejects `workOrderId`. `set_resume_conditions` has the
entry and accepts it. The tools' own descriptions say "Pass workOrderId".

**Impact:** a native tool-caller following the description gets
`VALIDATION_ERROR`; it must discover `orderId`/`order_id` instead.

**Exact fix:** add
`get_work_order_resume: ['workOrderId','work_order_id']` and
`resume_work_order: ['workOrderId','work_order_id']` to `TOOL_ARG_KEYS_BY_NAME`
(or give both entries `WORK_ORDER_ID_PROPERTIES`).

**Positive regression:** a call with `workOrderId` validates and reaches the
handler.

**Negative regression:** an unrelated unknown property is still rejected.

---

## AS-14 — Low: `advance_one_day` grouped under labor

**Where:** `src/farmbench/tools/registry/labor.ts` (order 47.15).

**Evidence (source-verified):** the tool is a clock control handled by
`invokeToolCore`, but it is registered in the labor domain while `end_phase`,
`end_day` and `reflect` live in `clockToolEntries`.

**Impact:** discoverability/grouping drift only; behavior is correct.

**Exact fix:** move the entry to `src/farmbench/tools/registry/clock.ts#clockToolEntries`
at an order next to `end_phase`/`end_day` (keeping the dispatcher special case).

**Positive regression:** `toolViews()` reports `advance_one_day` under the clock
domain and it still advances one day.

**Negative regression:** calling it at Night still returns `PHASE_NOT_ALLOWED`,
and on the horizon day still returns `LIMIT_REACHED`.
