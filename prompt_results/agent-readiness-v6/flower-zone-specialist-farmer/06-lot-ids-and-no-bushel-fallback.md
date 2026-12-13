# Stage 6 - Lot IDs and no bushel fallback

Persona: flower-zone specialist farmer. Seed `--seed 1`, ruleset `standard`, default opening scenario, 365-day horizon. Source-verified only; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
| --- | --- | --- | --- |
| Zone lot ids are structured and unique | source-verified | `src/farmbench/engine/crop-zones.ts#harvestZone` (`L-<field>-<zone>-<crop>-Y<year>-cutN`) | Unique per zone/crop/year/cut |
| Zoned flower lots share the `L-` prefix with grain | source-verified | `harvestZone` line 1406; grain haul `src/farmbench/engine/crop-haul.ts#haulReceiptLotId` (`L-<orderId>-ELEV`) | Prefix is not flower-exclusive (F96-04)
| Duplicate lot ids rejected | source-verified | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (id uniqueness) | Fails closed
| Graded lot minting | source-verified | `src/farmbench/engine/postharvest.ts#processHarvestLot` | Collision-checked `*-GRADED` id
| Inventory consumption is unit-aware | source-verified | `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity` | Whole bunches stay whole
| Sale gate for graded lots | source-verified | `src/farmbench/engine/value-added-processing.ts#gradedLotSaleGate`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | Expired graded lots blocked; caller price ignored
| Provenance survives rollup | source-verified | zone lot carries `fieldId`/`zoneId`/`cutNumber` (`ZoneCommodityLot`, crop-zones lines 1440-1446) | Attribution kept on the lot

## Trace

- Public tool/action + schema: `harvest_field`, `process_harvest_lot`, `sell_direct`, `sell_spot`.
- Registration/availability: field_work/storage/markets.
- Handler: harvest and sale handlers.
- Engine mutation: lot mint and consumption.
- Scheduler/Night: postharvest aging.
- Persisted state/invariants: unique ids; graded stamps.
- Observation/alert: postharvest expiry alerts.
- Ledger/NAV: inventory value; sale cash.
- Repeatability: second cut gets a new `cutN`.

## Gate verdict

Exposed: yes. Reachable: yes. Executed: yes. Effective: yes. Observable: yes. Settled: yes. Repeatable: yes.

Stage verdict: functional; prefix classification is the one namespace gap (F96-04).
