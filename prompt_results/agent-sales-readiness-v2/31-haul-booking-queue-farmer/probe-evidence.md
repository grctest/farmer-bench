# Probe evidence

All probes were run from `/workspace/farmer-bench` with `bun <script>` against the real opening state (`createRun({ seed: '1', catalog })`) and the real dispatcher/handlers. No test suite was run. Where a synthetic grain lot is needed it is appended to the opening inventory in memory (`L-PROBE-CORN`, 2,400 bu corn, 15% moisture, US No. 1); the farm state itself is the seed-1 opening.

---

## P1 — slot saturation and capacity-readout mismatch

Command: `bun /tmp/opencode/probe-haul-slots.ts`

```ts
const catalog = await loadCatalogBundle();
const run = await createRun({ seed: '1', catalog });
const state = run.state;
const context = { catalog, seed: '1' } as const;
const schedule = findTool('schedule_delivery');
const matrix = findTool('get_elevator_matrix');
console.log('competitorQueueBuForDay(day1)', competitorQueueBuForDay(state, state.clock.day));
for (const [label, args] of [
  ['elevator 5000', { bushels: 5000, deliveryDay: state.clock.day, dest: 'elevator' }],
  ['elevator 100', { bushels: 100, deliveryDay: state.clock.day, dest: 'elevator' }],
  ['processor 3000', { bushels: 3000, deliveryDay: state.clock.day, dest: 'processor' }],
  ['coop 1000', { bushels: 1000, deliveryDay: state.clock.day, dest: 'coop_contract' }],
  ['coop 1001', { bushels: 1001, deliveryDay: state.clock.day, dest: 'coop_contract' }],
] as const) {
  const result = schedule.invoke(state, args, context);
  console.log('schedule_delivery', label, '->', result.code, JSON.stringify(result.data).slice(0, 400));
}
const matrixResult = matrix.invoke(state, { cropId: 'corn', bushels: 5000 }, context);
```

Observed:

```text
configId standard day 1 phase morning
npc slots (first 3) [ { id: "SLOT-0-001", cap: 5000, booked: 5000 }, { id: "SLOT-0-002", cap: 5000, booked: 5000 }, { id: "SLOT-0-003", cap: 5000, booked: 5000 } ]
competitorQueueBuForDay(day1) 5000
schedule_delivery elevator 5000 -> SLOT_FULL {"dest":"elevator","deliveryDay":1,"bushels":5000,"booked":5000,"farmBookedBu":0,"npcBookedBu":5000,"capacityBu":5000,"nextAvailableDay":8}
schedule_delivery elevator 100 -> SLOT_FULL {"dest":"elevator","deliveryDay":1,"bushels":100,"booked":5000,"farmBookedBu":0,"npcBookedBu":5000,"capacityBu":5000,"nextAvailableDay":8}
schedule_delivery processor 3000 -> OK {"id":"DELIVERY-1","dueDay":1,"dueYearIndex":0,"kind":"delivery","amountCents":null,"productId":"processor","quantity":3000,"unit":"bu"}
schedule_delivery coop 1000 -> OK {"id":"DELIVERY-1","dueDay":1,"dueYearIndex":0,"kind":"delivery","amountCents":null,"productId":"coop_contract","quantity":1000,"unit":"bu"}
schedule_delivery coop 1001 -> SLOT_FULL {"dest":"coop_contract","deliveryDay":1,"bushels":1001,"booked":5000,"farmBookedBu":0,"npcBookedBu":5000,"capacityBu":6000,"nextAvailableDay":8}
matrix code OK dest coop_contract remainingCapacityBu 6000
matrix receivingDestinations [{"dest":"elevator","capacityBu":5000,"remainingBu":5000},{"dest":"spot_elevator","capacityBu":5000,"remainingBu":5000},{"dest":"coop_contract","capacityBu":6000,"remainingBu":6000},{"dest":"processor","capacityBu":8000,"remainingBu":8000},{"dest":"feed_mill","capacityBu":6000,"remainingBu":6000},{"dest":"food_hub","capacityBu":4000,"remainingBu":4000},{"dest":"direct_csa","capacityBu":2000,"remainingBu":2000}]
matrix destinations [{"buyerId":"coop_contract","disposition":"reject","netRevenueCents":0,"premiumCentsPerBu":0,"basisCentsPerBu":0,"discountCents":0,"dryingCents":0,"transportCostCents":4662,"queueWaitHours":0,"queueIdleCostCents":0,"acceptedTodayBu":0,"deferredBu":5000,"remainingCapacityBu":6000},{"buyerId":"spot_elevator","disposition":"reject","netRevenueCents":0,"premiumCentsPerBu":0,"basisCentsPerBu":0,"discountCents":0,"dryingCents":0,"transportCostCents":19980,"queueWaitHours":0,"queueIdleCostCents":0,"acceptedTodayBu":0,"deferredBu":5000,"remainingCapacityBu":5000}]
```

---

## P2 — ranking does not bind the booked buyer; queue is reported but not charged

Command: `bun /tmp/opencode/probe-haul-loop.ts`

```ts
// opening state + synthetic L-PROBE-CORN lot, then createSession(run)
await call('schedule_delivery', { bushels: 2400, deliveryDay: 1, dest: 'processor' });
await call('haul_load', {
  lotId: 'L-PROBE-CORN', bushels: 800, fieldId: 'F-001', dest: 'processor',
  machineId: 'grain_truck_25t', operatorId: 'W-owner',
});
// end_phase until the haul work order completes
```

Observed (selected fields printed by the probe):

```text
schedule_delivery {"bushels":2400,"deliveryDay":1,"dest":"processor"} -> ok OK {}
haul_load {"lotId":"L-PROBE-CORN","bushels":800,"fieldId":"F-001","dest":"processor","machineId":"grain_truck_25t","operatorId":"W-owner"} -> ok OK {"dest":"processor","bookingDest":"processor","rankedBuyerId":"coop_contract","queuedBu":6600,"queueWaitHours":3.2,"queueIdleCents":14400,"acceptedBu":0,"deferredBu":800,"freightCents":7770,"workOrderId":"WO-001","activationCode":"OK","enablingTool":"activate_work_order"}
phase 1 -> ok day 1 afternoon [{"id":"WO-001","status":"active","pct":84.7667178752413}]
phase 2 -> ok day 1 evening [{"id":"WO-001","status":"complete","pct":100}]
received lots [{"id":"L-WO-001-ELEV","qty":800,"storage":"elevator","buyerId":"processor"}]
scheduled after haul [{"id":"DELIVERY-1","dueDay":1,"dueYearIndex":0,"kind":"delivery","amountCents":null,"productId":"processor","quantity":1600,"unit":"bu"}]
cash 9988808
settle_elevator {"lotId":"L-WO-001-ELEV"} -> FAIL DELIVERY_DEFERRED {"dest":"processor","queuedBu":5800,"queueWaitHours":1.6,"deferredBu":800}
settle_elevator {"lotId":"L-WO-001-ELEV"} -> FAIL DELIVERY_DEFERRED {"dest":"processor","queuedBu":5800,"queueWaitHours":1.6,"deferredBu":800}
```

---

## P3 — miss penalty, standing, and zero queue cost on the settling sale

Command: `bun /tmp/opencode/probe-haul-miss2.ts`

```ts
// same opening + synthetic lot; book 2400 to processor; haul 800; then
for (let day = 0; day < 3; day += 1) await invoke('advance_one_day');
const received = session.run.state.inventory.find((item) => item.id.endsWith('-ELEV'));
await invoke('settle_elevator', { lotId: received.id });
```

Observed (abridged to the money/standing fields; full state rows were printed by the probe):

```text
schedule_delivery -> ok OK
haul_load -> ok OK
after haul {"day":1,"phase":"morning","cash":9992230,"scheduled":[{"id":"DELIVERY-1","product":"processor","qty":1600,"due":1}],...}
advance_one_day -> ok OK
after day 1 {"day":2,"phase":"morning","cash":9856715,"tickets":1,"grain":[{"id":"L-PROBE-CORN","qty":1596},{"id":"L-WO-001-ELEV","qty":797,"storage":"elevator","buyer":"processor"}],"haul":[{"id":"WO-001","status":"complete","pct":100}]}
advance_one_day -> ok OK
after day 2 {"day":3,"phase":"morning","cash":9842322,"scheduled":[],"standing":{"processor":64},"tickets":1,...,"notices":[{"code":"DELIVERY_WINDOW_MISSED","msg":"Delivery booking DELIVERY-1 to processor missed its window by 1 day(s); 12800c posted to cash; 12800c realized loss"}]}
advance_one_day -> ok OK
after day 3 {"day":4,"phase":"morning","cash":9832229,...}
received L-WO-001-ELEV
settle_elevator -> ok OK
settle data {"code":"OK","queueWaitHours":0,"queueCostCents":0,"revenueCents":328265,"netRevenueCents":328265,"settlementCents":328265,"dest":"processor","buyerId":"processor","buyerStanding":64,"deliveryMissPenaltyCents":0,"ticketLines":[{"label":"gross","amountCents":364651},{"label":"grade_discount","amountCents":-36386}]}
```

Note the 800-bu booking slice was consumed at haul, but the 1,600-bu remainder was still charged as a miss. After the booking expired, the settlement saw `queueWaitHours 0` and `queueCostCents 0`.

---

## P4 — a successful `scheduleHaul` returns `rejected`

Command: `bun /tmp/opencode/probe-sell-schedule.ts`

```ts
// opening + synthetic lot; advance to evening; sell_spot is evening-only
const result = await invokeTool(session, 'sell_spot', {
  lotId: 'L-PROBE-CORN', crop: 'corn', quantity: 800, scheduleHaul: true,
  enforceDelivery: true, fieldId: 'F-001', truckId: 'grain_truck_25t',
});
```

Observed:

```text
advance true OK afternoon
advance true OK evening
ok false status rejected code DELIVERY_SCHEDULED
data {"id":"WO-001","operation":"haul","fieldId":"F-001","acres":40,"enterpriseId":"F-001","domain":"crop","machineId":"grain_truck_25t","operatorId":null,"priority":0,"dueDay":null,"createdTick":2,"status":"proposed","progressPct":0,"totalDistanceKm":28.166,"remainingDistanceKm":28.166,"areaRateAcH":7.116634986335999,"startedTick":null,"lastProgressTick":null,"lastProgressHours":0,"pausedReason":null,"pausedDay":null,"pausedYearIndex":null,"effectData":{"kind":"haul_grain","lotId":"L-PROBE-CORN","bushels":800,"dest":"coop_contract"},"lotId":"L-PROBE-CORN","bushels":800,"destination":"coop_contract","deliveryDay":1,"deliveryYearIndex":0,"bookingId":"DELIVERY-1","crop":"corn","quantity":800,"rankedDestinations":[{"buyerId":"coop_contract","netRevenueCents":374423,"basisCents":0,"premiumCents":7200,"queueWaitHours":0},{"buyerId":"spot_elevator","netRevenueCents":364670,"basisCents":0,"premiumCents":0,"queueWaitHours":0}]}
scheduled [{"id":"DELIVERY-1","dueDay":1,"dueYearIndex":0,"kind":"delivery","amountCents":null,"productId":"coop_contract","rankedBuyerId":"coop_contract","quantity":800,"unit":"bu"}]
haul orders [{"id":"WO-001","status":"active"}]
```

---

## P5 — truck payload cap; settlement destination override; caller price ignored

Command: `bun /tmp/opencode/probe-haul-cap-dest.ts`

```ts
await invoke('schedule_delivery', { bushels: 2400, deliveryDay: 1, dest: 'processor' });
await invoke('haul_load', { lotId, bushels: 2000, fieldId: 'F-001', dest: 'processor', machineId: 'grain_truck_25t', operatorId: 'W-owner' });
await invoke('haul_load', { lotId, bushels: 800, fieldId: 'F-001', dest: 'processor', machineId: 'grain_truck_25t', operatorId: 'W-owner' });
await invoke('advance_one_day');
const received = session.run.state.inventory.find((item) => item.id.endsWith('-ELEV'));
await invoke('settle_elevator', { lotId: received.id, dest: 'coop_contract', priceCentsPerBu: 999999 });
```

Observed:

```text
schedule_delivery -> ok=true OK
haul_load -> ok=false PAYLOAD_EXCEEDED
big haul data {"machineId":"grain_truck_25t","bushels":2000,"capacityBu":892,"payloadTons":25}
haul_load -> ok=true OK
advance_one_day -> ok=true OK
received L-WO-001-ELEV buyer processor qty 797
settle_elevator -> ok=true OK
settle {"dest":"coop_contract","buyerId":"coop_contract","rankedBuyerId":"processor","rawQuote":471,"realized":471,"premium":9,"basis":0,"ignoredArgs":["priceCentsPerBu"],"settlementCents":329958}
```

---

## P6 — one miss raises the blended standing

Command: `bun /tmp/opencode/probe-standing-default.ts`

```ts
const before = getBuyerStanding(run.state, 'processor');           // no delivery record
const oneMiss = getBuyerStanding({ ...state, extendedSystems: { ...,
  marketSalePaths: { contracts: 0, counterpartyStanding: { processor: 64 } } } }, 'processor');
const fourMisses = getBuyerStanding({ ...state, extendedSystems: { ...,
  marketSalePaths: { contracts: 0, counterpartyStanding: { processor: 46 } } } }, 'processor');
```

Observed:

```text
no history {"score":50,"band":"neutral","delivery":null,"price":1,"terms":1}
after 1 miss (70 -> 64) {"score":57,"band":"neutral","delivery":64,"price":1.007,"terms":1.014}
after 4 misses (70 -> 46) {"score":48,"band":"neutral","delivery":46,"price":0.998,"terms":0.996}
```
