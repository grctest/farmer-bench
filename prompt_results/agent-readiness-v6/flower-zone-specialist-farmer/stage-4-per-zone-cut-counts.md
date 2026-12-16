# Stage 4 — Per-zone cut counts

**Verdict: fully functional.** Each zone cut returns a positive integer count, a cut number and a unique lot id; the field rollup does not collapse distinct stands.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `harvest_field` with zone scope | source-verified |
| Reachable | pass | zone stand flowering inside the cut window with cuts remaining (`flowerStandHarvestReady`, `crop-zones.ts:863-877`) | source-verified |
| Executed | pass | `planHarvestFanout` (`zone-fanout.ts:269`), `harvestZone` (`crop-zones.ts:1195+`) | source-verified |
| Effective | pass | per-zone `cutsThisYear` increments; `-cutN` lot id; history row per cut | source-verified |
| Observable | pass | zone alerts expose cut count and grade | source-verified |
| Settled/durable | pass | per-zone labour key `field:zone`; lots persist | source-verified |

## Trace

- Engine: `planHarvestFanout` (`zone-fanout.ts`), `harvestZone` (`crop-zones.ts`), `fieldRollupCropId` (`crop-zones.ts:1513`).
- Persisted state: zone cut counter, `zoneHistories`, lots.
- Observation: `buildZoneAlerts`.
- Ledger/NAV: cut labour and inventory.

## Notes

`fieldRollupCropId` returns null when zones disagree, so distinct stands are not collapsed; a homogeneous field rolls up to the shared crop. Zone cuts use the catalog cutting plan, never a caller-authored count.
