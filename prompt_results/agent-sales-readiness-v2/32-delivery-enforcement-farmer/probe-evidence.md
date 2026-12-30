# Probe evidence

All probes run with `seed: '1'` through the public dispatcher
(`src/farmbench/runner/dispatcher.ts#createSession` / `#invokeTool`). Scripts
and raw JSON outputs live in `run/`.

## Probes

| Script | Output | What it shows |
|---|---|---|
| `run/probe-default.ts` | `run/probe-default.out.json` | Default `standard` run has `deliveryEnforcementEnabled=true`; `sell_spot` settles `OK` with `deliveryEnforcementEnabled:false`, +45,885c, lot stays in bin; `enforceDelivery:true` returns `DELIVERY_REQUIRED`; `get_observation` has no enforcement field |
| `run/probe-enforced.ts` | `run/probe-enforced.out.json` | Enforced chain: `DELIVERY_REQUIRED` → booking → still `DELIVERY_REQUIRED` → `haul_load` (freight 3,330c) → 2 ticks → receipt at elevator → `sell_spot` +22,942c → `settle_elevator` +23,000c |
| `run/probe-deferred.ts` | `run/probe-deferred.out.json` | 6,000 bu ticket against 5,000 bu/day unloading → `DELIVERY_DEFERRED`, deferredBu 1,000, cash 0, lot unchanged |
| `run/probe-schedulehaul.ts` | `run/probe-schedulehaul.out.json` | `sell_spot scheduleHaul:true` → `DELIVERY_SCHEDULED`, booking + proposed haul work order, cash 0 |
| `run/probe-miss.ts` | `run/probe-miss.out.json` | Missed day-200 booking: standing 70→64, 800c penalty, booking removed, notice `enablingTool: manage_markets` |

## Key observed values

```json
// probe-default.out.json
"run": { "configId": "standard", "hasElevatorSeam": false, "deliveryEnforcementEnabled": true },
"observationEnforcementGrep": null,
"defaultSell": { "code": "OK", "deliveryEnforcementEnabled": false,
                 "buyer": null, "deliveredLotId": null,
                 "netRevenueCents": 45885, "cashDelta": 45885,
                 "lotQtyAfter": 900, "lotStorageAfter": "grain_bin_hopper" },
"escalatedSell": { "code": "DELIVERY_REQUIRED", "cashDelta": 0 }
```

```json
// probe-enforced.out.json
"sellBeforeBooking": { "code": "DELIVERY_REQUIRED", "cashDelta": 0, "lotQty": 1000 },
"sellAfterBookingNoHaul": { "code": "DELIVERY_REQUIRED" },
"haul": { "code": "OK", "workOrderId": "WO-001", "activationCode": "OK",
          "freightCents": 3330, "acceptedBu": 100, "deferredBu": 0 },
"ticksToReceipt": 2,
"receipt": { "id": "L-WO-001-ELEV", "quantity": 100, "storageStructureId": "elevator" },
"sellAfterDelivery": { "code": "OK", "buyer": "direct_csa",
                       "deliveredLotId": "L-WO-001-ELEV", "cashDelta": 22942 },
"settleElevator": { "code": "OK", "settlementCents": 23000,
                    "ticketId": "SETTLE-WO-001-0-201-L-WO-001-ELEV", "cashDelta": 23000 },
"callerPriceInList": { "code": "INVALID_SALE", "rejectionCode": "CALLER_PRICING_IGNORED" }
```

```json
// probe-deferred.out.json
"deferredSell": { "code": "DELIVERY_DEFERRED",
                  "data": { "destination": "coop_contract", "quantity": 6000,
                            "queuedBu": 0, "deferredBu": 1000 },
                  "cashDelta": 0, "lotQtyAfter": 7000 }
```

```json
// probe-miss.out.json
"standingAfter": { "elevator": 64 },
"missNotices": [ { "id": "NOTICE-DELIVERY-MISSED-0-201-DELIVERY-1",
                   "penaltyCents": 800, "enablingTool": "manage_markets" } ]
```

## Limits

- Probes place the clock at day 200 (evening for `sell_spot`; morning for
  booking/haul) and inject one harvested corn lot, because a live harvest takes
  most of a season.
- A full 1,460-tick season was not run (~40 minutes at ~1.6 s/tick).
- `probe-deferred` uses an elevator-stored 7,000 bu lot to exceed the daily
  throughput; a high book at a single destination behaves the same way.
- The `probe-enforced` `scheduleHaul` attempt at day 201 returned
  `SMOKE_RESTRICTED` from the seeded weather work window; `probe-schedulehaul`
  proves the branch at day 200 evening.
