# Stage 5 — Spray damage and pests

Question: does `sprayDamageForDeposit` burn only the over-sprayed zone, and does pest pressure move to neighbouring zones rather than vanish?

## What works

- `sprayDamageForDeposit` (`spatial-nutrients-spray-health.ts#sprayDamageForDeposit`) is pure and local: prior damage plus `(overRate-1.5)*0.4` above 1.5× label, capped at 0.5, plus an optional large-weed penalty. It is shared with the legacy field path (`crop-operations.ts:1168`).
- `applySprayToZones` (`#applySprayToZones`) computes the outcome per targeted zone and writes `sprayDamage`, `weedSeedbank`, `sprayApplications`, `sprayRateByProduct`, `resistanceByMoa`, `reiUntilTick` and `phiUntilDay`; non-target zones are returned unchanged.
- `spreadPestZoneToZone` is live: `applySpilloverProducer` (`crop-zone-commit.ts:1678-1715`) loops zone pairs with deterministic hash draws and is called after every zone commit. The kernel caps the per-tick hazard at `INTER_ZONE_SPILLOVER_CAP` (0.05).

## What is broken

- Zone `sprayDamage` is stored but not settled: it is not read by `qDay`/`gridQuality`, not rolled into `field.sprayDamage` (only `describeFieldZones` rolls it, `field-zones.ts:557`), and not priced at harvest. It is advisory.
- `applySprayToZones` is called without `windMs` or `driftLossFactor` (`crop-zone-commit.ts:1424-1433`), so the drift-transport branch never runs in the live zone path.
- Pest spillover moves zone `pestLevel`/`diseaseLevel`, but those are not the grid's `pest` quality channel (the grid reads max zone pest as `fieldPestQuality`, `grid-tick.ts:684-700`), so the effect is indirect and coarse.

## Assessment

Local damage arithmetic and pest spillover exist; local *consequence* of spray damage does not. The pest half is the stronger of the two.

Runtime behavior: **not re-probed**.
