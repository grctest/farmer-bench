# Probe evidence

All probes run with `seed: '1'` through the public dispatcher
(`src/farmbench/runner/dispatcher.ts#createSession` / `#invokeTool`). Scripts
and raw JSON outputs live in `run/`.

## Probes

| Script | Output | What it shows |
|---|---|---|
| `run/probe-matrix.ts` | `run/probe-matrix.out.json` | `get_elevator_matrix` net-revenue ordering at 1,000 bu; `rankingBypassed` on a forced dest; observation exposes no per-buyer terms |
| `run/probe-basis.ts` | `run/probe-basis.out.json` | caller basis/price rejection: `settle_elevator` echoes `ignoredArgs`; `get_elevator_matrix` schema-rejects; `sell_spot` silently ignores `basisCentsPerBu`/`priceCentsPerBu` |
| `run/probe-competitor.ts` | `run/probe-competitor.out.json` | competitor day advance / 100% capacity / idle rivals: queue and price unchanged; only shared remaining capacity moves |
| `run/probe-queue.ts` | `run/probe-queue.out.json` | 5,000 bu booking: occupancy changes coop queue 6.486h vs 0; haul actual 7h vs ranked 6.486h (2,313c mismatch) |
| `run/probe-settle.ts` | `run/probe-settle.out.json` | full loop: rank `direct_csa` → booking → haul (freight 2,220c) → receipt `buyerId: direct_csa` → `settle_elevator`; paid 249,500c (book 500c/bu) while `realizedPriceCentsPerBu: 531`; low-book lot pays 200c/bu; NAV delta 0; reputation 50→52 |

## Key observed values

```json
// probe-matrix.out.json (1,000 bu corn, day 200)
"ordering": {
  "rankedBuyerId": "coop_contract",
  "marketQuoteCentsPerBu": 460,
  "sortedByNet": true,
  "destinations": [
    {"buyerId": "coop_contract", "netRevenueCents": 467446,
     "premiumCentsPerBu": 9, "basisCentsPerBu": 0,
     "transportCostCents": 1554, "queueWaitHours": 0},
    {"buyerId": "spot_elevator", "netRevenueCents": 453340,
     "premiumCentsPerBu": 0, "basisCentsPerBu": 0,
     "transportCostCents": 6660, "queueWaitHours": 0}
  ]
}
"observation": {"hasBuyerTerms": false, "hasFreight": true, "hasOccupancy": true}
```

```json
// probe-basis.out.json
"settleWithCallerMarks": {"code": "OK",
  "data": {"ignoredArgs": ["priceCentsPerBu","basisCentsPerBu","premiumCentsPerBu"],
           "basisCentsPerBu": 0, "premiumCentsPerBu": 0,
           "realizedPriceCentsPerBu": 460, "settlementCents": 230000},
  "cashDeltaCents": 230000}
"spotWithKnownPriceArg": {"code": "INVALID_SALE",
  "data": {"ignoredArgs": ["priceCents"], "rejectionCode": "CALLER_PRICING_IGNORED"}}
"spotWithCallerBasis": {"code": "OK", "data": {"effectivePriceCentsPerUnit": 460}}
"spotWithCallerPrice": {"code": "OK", "data": {"effectivePriceCentsPerUnit": 460}}
"matrixWithCallerBasis": {"code": "VALIDATION_ERROR",
  "data": {"issues": [{"message": "must NOT have additional properties"}]}}
```

```json
// probe-competitor.out.json (500 bu corn)
"baseline":                  {"npcBookedBu": 4000, "queuedBu": 3500, "direct_csa.netRevenueCents": 278280}
"afterCompetitorDayAdvance": {"npcBookedBu": 4000, "queuedBu": 3500, "direct_csa.netRevenueCents": 278280}
"rivalsAtFullCapacity":      {"npcBookedBu": 4000, "queuedBu": 3500, "direct_csa.netRevenueCents": 278280}
"rivalsIdle":                {"npcBookedBu": 0,    "queuedBu": 0,    "direct_csa.netRevenueCents": 278280}
```

```json
// probe-queue.out.json (5,000 bu delivery booked to coop_contract, 500 bu offered)
"rankWithBookingAndNpcQueue": {
  "npcBookedBu": 4000,
  "coop_contract": {"queueWaitHours": 6.486, "queueIdleCostCents": 29187, "netRevenueCents": 204536}
}
"rankWithBookingIdleRivals": {
  "coop_contract": {"queueWaitHours": 0, "queueIdleCostCents": 0, "netRevenueCents": 233723}
}
"haulToBookedBuyer": {
  "code": "OK", "dest": "coop_contract", "queuedBu": 8500,
  "queueWaitHours": 7, "queueIdleCents": 31500,
  "rankedQueueWaitHours": 6.486, "rankedQueueIdleCostCents": 29187
}
```

```json
// probe-settle.out.json (500 bu corn, day 200/201)
"rank": {"dest": "direct_csa", "rankedBuyerId": "direct_csa",
          "topOffer": {"netRevenueCents": 278280, "premiumCentsPerBu": 101}}
"receipt": {"id": "L-WO-001-ELEV", "quantity": 499,
            "storageStructureId": "elevator", "buyerId": "direct_csa"}
"settle": {"code": "OK",
  "data": {"dest": "direct_csa", "buyerId": "direct_csa",
           "premiumCentsPerBu": 96, "realizedPriceCentsPerBu": 531,
           "rankedNetRevenueCents": 262749, "settlementCents": 249500,
           "netRevenueCents": 249500, "priceCentsPerUnit": 500,
           "paidQuantity": 499, "buyerReputationScore": 50},
  "cashDeltaCents": 249500, "navDeltaCents": 0}
"settleLowBook": {"code": "OK",
  "data": {"premiumCentsPerBu": 96, "realizedPriceCentsPerBu": 531,
           "priceCentsPerUnit": 200, "settlementCents": 99800},
  "cashDeltaCents": 99800}
```

## Limits

- The clock is anchored at day 200 evening (matrix) and day 201 afternoon
  (booking/haul) because a live harvest spans most of a season; the lot is
  injected with harvested attributes.
- `probe-settle` settles 499 bu (the receipt was 499 after the haul shrink); the
  applied grade on that seeded probe was `US No. 3` with a 13,248c haircut — the
  paid 500c/bu equals the injected 500c/bu book value, and the low-book lot
  (200c/bu) isolates the book-value cap independently of the grade line.
- A full 365-day, 1,460-tick season was not ticked (~40 min at ~1.6 s/tick);
  season-scale claims are `source-verified`.
