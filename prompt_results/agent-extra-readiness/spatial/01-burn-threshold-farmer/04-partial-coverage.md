# Stage 4 — Partial coverage

Question: is `workedFraction` used so an unworked cell contributes zero burn rather than lowering the mean burn of worked cells?

## Mechanism

- `coverageCappedRate(rate, workedFraction)` (`spatial-nutrients-spray-health.ts:497`) multiplies the rate by `min(1, workedFraction)`, so a 2× pass over half the field deposits 1× on the covered cells instead of 2× (probe 3: `coverageCappedRate(2, 0.5) = 1`, `(2, 1) = 2`, `(2, undefined) = 2`).
- `applyFertilizerToZones`, `applySprayToZones`, `applyManureToZones` all call it and only merge the soil of `targetZoneIds`; untouched zones keep their soil (probe 3: partial pass `{Z-01: 375.21, Z-02: 95}`; full pass `{Z-01: 655.43, Z-02: 95}`). There is no field-wide averaging of the worked and unworked cells.
- The pure-function `workedFraction(mask)` in `spatial/coverage.ts:156` is the mask measure used by work-order coverage (`scheduler/work-orders.ts:1308`) only as a cross-check; it is *not* what feeds the zone kernel.

## What the live caller passes

The only live caller of the zone kernels is `applyZoneDECommit` (`crop-zone-commit.ts:1089`):

- `zoneWorkedFraction(order, zoneId)` (`crop-zone-commit.ts:203`) returns `order.zoneProgress[zoneId] / 100`.
- The commit fires from `newlyCompletedZones(order, advanced)` (`scheduler/index.ts:1155`), which only yields a zone that just satisfied `isZoneComplete` (`work-orders.ts:1383`: `zoneProgress >= 100`).
- `commitZone(order, zoneId)` (`work-orders.ts:1416`) throws `cannot commit incomplete zone` if the zone is not at 100%.

So at the moment the kernel runs, `zoneProgress === 100` and `workedFraction === 1` — always. Probe 4 confirms it in the recorded audit log:

```json
"zoneApplicationLog": {
  "WO-002:Z-01": [
    { "zoneId": "Z-01", "ratePerAcre": 250, "rateUnit": "lb/ac", "workedFraction": 1, "day": 122 }
  ]
}
```

`effectData.workedFraction` is also read for pen-manure spreads (`crop-zone-commit.ts:1790`), but no live code ever writes that key into `effectData` (`rg 'workedFraction:'` finds only readers). Therefore **the partial-coverage cap never caps in a live run**; it is exercised by `tests/unit/engine/spatial-nutrients-spray-health.test.ts` and `p1-spatial-realism.test.ts` only.

## Can the agent ask for a partial pass?

- A zone-targeted order (`zoneId` / `zones[]`) uses persisted zone acres. A caller-supplied acreage that differs from the zone is **echoed as `ignoredArgs`** (`resolveZoneRequest`, `registry-work-order-zones.ts:41-160`), and zone totals over `field.acres` are rejected.
- Without a zone, the request is a whole-field order. On a zoned field (`realism_v1`), the completion path fans out `applyZoneDECommit` to **every** zone (`scheduler/index.ts:2674`), with `zoneWorkedFraction` undefined for each — again full rate on the whole zone.
- A work order can be *partially progressed* mid-phase (probe 4: after one phase, `Z-01: 100, Z-02: 20.3`), and the partially progressed zone is not committed at all. The progress simply resumes next phase until 100%.

In practice the only partial-coverage granularity the agent has is **per zone** (e.g. 20 of 40 acres), which is exactly the half-field pass used in probe 4 — and that works: the treated zone burns, the untreated zone stays clean, and no mean dilution occurs.

## Verdict for this stage

The no-mean-dilution guarantee holds for the granularity the agent can actually request. The `workedFraction` rate cap is **inert on every live path**: it is only ever 1 or undefined. That is not a wrong result, but it means the documented partial-coverage guard is test-only (finding **F3**).
