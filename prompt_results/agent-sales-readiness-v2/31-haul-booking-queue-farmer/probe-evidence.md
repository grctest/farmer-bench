# Probe evidence

All probes run with `seed: '1'` through the public dispatcher
(`src/farmbench/runner/dispatcher.ts#createSession` / `#invokeTool`). Scripts
and raw JSON outputs live in `run/`.

## Probes

| Script | Output | What it shows |
|---|---|---|
| `run/probe-haul.ts` | `run/probe-haul.out.json` | Orientation, cap (`SLOT_FULL`), booking requirement (`SLOT_REQUIRED`), truck payload (`PAYLOAD_EXCEEDED` 892), freight charge, receipt after 2 ticks, `DELIVERY_DEFERRED` settle |
| `run/probe-obs.ts` | `run/probe-obs.out.json` | `get_observation.sales.elevator` slot readout vs the booking gate; `get_elevator_slots` arg validation; 1,000 + 500 cap rejection |
| `run/probe-matrix-edges.ts` | `run/probe-matrix-edges.out.json` | 24 % moisture default → all `reject`; `moisturePct` schema rejection; lot form ignores `bushels`; unlisted `processor` destination accepted and settled |
| `run/probe-miss.ts` | `run/probe-miss.out.json` | Expired bookings: 8 c/bu cash loss, standing 70 → 64, booking removed, notice text; coop basis −12, elevator/spot basis 0 |
| `run/probe-standing-price.ts` | `run/probe-standing-price.out.json` | Standing 64 → coop basis −12 c/bu → settlement 225,310 → 220,930; cash reconciles |
| `run/probe-caller-price.ts` | `run/probe-caller-price.out.json` | Caller `priceCentsPerBu: 99999` ignored (`ignoredArgs`), engine quote 469 settles 225,310 |
| `run/probe-year.ts` | `run/probe-year.out.json` | Standing survives the year boundary (64); day-364 miss; year-1 `TRAFFICABILITY` → `HARNESS_ERROR`; `LIMIT_REACHED` |
| `run/probe-direct-premium.ts` | `run/probe-direct-premium.out.json` | `direct_csa` (ranked by the elevator matrix) settles through `settle_elevator` at a 97 c/bu premium, 229,540 c |

## Key observed values

```json
// probe-haul.out.json
"matrixByLot": { "code": "OK", "quantityRanked": 5000, "dest": "coop_contract" },
"haulNoBooking": { "code": "SLOT_REQUIRED" },
"elevatorOverNpc": { "code": "SLOT_FULL", "booked": 4000, "npcBookedBu": 4000,
                     "capacityBu": 5000, "nextAvailableDay": null },
"bookCoop5000": { "code": "OK" },
"overbookCoop": { "code": "SLOT_FULL", "booked": 5000, "capacityBu": 6000,
                  "nextAvailableDay": 201 },
"haulOverPayload": { "code": "PAYLOAD_EXCEEDED", "capacityBu": 892 },
"haul": { "code": "OK", "freightCents": 777, "queueWaitHours": 6.216,
          "queueIdleCents": 27972, "acceptedBu": 0, "deferredBu": 892 },
"ticksToReceipt": 2,
"receipt": { "id": "L-WO-001-ELEV", "quantity": 892, "storageStructureId": "elevator" },
"settle": { "code": "DELIVERY_DEFERRED", "queueWaitHours": 4.432 }
```

```json
// probe-miss.out.json
"counterpartyStanding": { "elevator": 64, "coop_contract": 64 },
"missNotices": [ { "penaltyCents": 4000, "enablingTool": "manage_markets" }, ... ],
"rankedAfterMiss": [ { "buyerId": "coop_contract", "basisCents": -12000 },
                     { "buyerId": "spot_elevator", "basisCents": 0 } ]
```

```json
// probe-year.out.json
"standingAfterRollover": { "coop_contract": 64 },
"buyerStandingYear1": { "score": 57, "deliveryStanding": 64 },
"year1Attempts": [ { "code": "HARNESS_ERROR",
  "message": "tool haul_load returned unregistered result code TRAFFICABILITY" } ]
```

## Limits

- Probes place the clock at day 200 (or day 364 for the rollover) rather than
  ticking a full season; a harvested corn lot is injected because a live harvest
  takes most of a season.
- A full 1,460-tick year was not run: 40 `endPhase` ticks took 65,832 ms
  (~1.65 s/tick), so a complete season tick is ~40 minutes.
