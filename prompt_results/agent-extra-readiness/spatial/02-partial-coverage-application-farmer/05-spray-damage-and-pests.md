# Spray damage and pests

## Scope

Does `sprayDamageForDeposit` burn only the over-sprayed zone, and does pest pressure move to
neighbouring zones rather than vanish?

## What works

- **Spray damage is local to the target zone.** `applySprayToZones` maps only `targetZoneIds` and
  writes `sprayDamage` on those zones. Probe 5 (herbicide-broadleaf, 5 L/ac = 2× the 2.5 L/ac label,
  `workedFraction: 1`, target Z-01): Z-01 `sprayDamage: 0.2`; Z-02 is returned unchanged. The
  deposit log is `depositLPerAcre: 5`.
- **The over-rate curve is a real threshold.** `sprayDamageForDeposit` returns prior damage at ≤1.5×
  label (probe 5: 1× and 1.5× → 0), `(overRate − 1.5) × 0.4` above (2× → 0.2, 3× → 0.6), capped at
  `SPRAY_DAMAGE_CAP = 0.7`.
- **Pest pressure moves to neighbours.** `spreadPestZoneToZone` is a per-tick hazard capped at
  `INTER_ZONE_SPILLOVER_CAP = 0.05` and is called by `applySpilloverProducer`
  (`crop-zone-commit.ts:2196`) from every zone-commit branch. Probe 5: with Z-01 pest 0.9 / disease
  0.6, Z-02 grows `pest 0.05 → 0.05135`, `disease 0.05 → 0.0989` instead of vanishing.
- **Per-cell spray damage reaches the live grid.** `grid-tick.ts:1151-1165` calls
  `sprayDepositCell` per cell (`damage01` accumulates, clamped by `SPRAY_DAMAGE_CAP`) and folds it
  into `physicalQuality`. (This also means the `spatial-internals.md` note calling
  `sprayDepositCell` "advisory-only — no live engine system calls it" is **stale**.)

## What is broken or missing

- **Two different caps.** The zone helper `sprayDamageForDeposit` caps at 0.7
  (`SPRAY_DAMAGE_CAP`), while the per-cell kernel `sprayDepositCell` caps a *single tick's* damage at
  0.5 (`kernels.ts:211`). Probe 5 at 5× label: zone helper 0.70 vs kernel 0.50. So the zone-level
  burn and the per-cell raster burn disagree above 2.5×.
- **Spillover ignores the run seed in the live path.** `scheduler/index.ts:1162` calls
  `applyZoneDECommit(deBase, committed, zoneId, completedClock, crops)` **without** the `seed`
  argument, so `applySpilloverProducer` keys on `farmbench` instead of the run seed. Probe 5 shows
  spillover differs between `seed: '1'` and `undefined` (Z-02 disease 0.0989 vs 0.05), i.e. seed-1
  replay is not the authority for live spillover.
- **Spillover is commit-only.** It fires only when a zone commits; a pass that stops mid-zone never
  propagates pests. Pest pressure is also a zone scalar — there is no per-cell pest field tied to the
  coverage mask.
- **No spray damage observability.** `get_grid_status` does not expose `sprayDamage`/`damage01`, and
  `zone.sprayDamage` is not in `get_zone_detail` (probe 1 keys; `getZoneDetail` has `diseaseLevel` /
  `pestLevel` but not `sprayDamage`).

## Evidence

- `runtime-probed`: `probes/probe-05-spray-damage-and-pests.seed1.ts` / `.out`
- `source-verified`: `src/farmbench/engine/spatial-nutrients-spray-health.ts#sprayDamageForDeposit`,
  `#applySprayToZones`, `#spreadPestZoneToZone`, `#SPRAY_DAMAGE_CAP`, `#INTER_ZONE_SPILLOVER_CAP`;
  `src/farmbench/engine/spatial/kernels.ts#sprayDepositCell`;
  `src/farmbench/engine/spatial/grid-tick.ts:1151-1165`;
  `src/farmbench/engine/crop-zone-commit.ts#applySpilloverProducer`;
  `src/farmbench/engine/scheduler/index.ts:1162`
- `doc-verified`: `lat.md/spatial-internals.md#Cell nutrient and spray health`,
  `lat.md/spatial-internals.md#Cell kernels`

## Outcome

**Mostly ready at zone granularity.** Local spray burn and neighbour pest movement both settle in
real state; the caps disagree between the zone and per-cell paths, and live spillover is not
seed-coupled.

**Post-implementation (2026-12-31): fixed.** `sprayDepositCell` and `sprayDamageForDeposit` share
`SPRAY_DAMAGE_CAP = 0.7`, the scheduler passes the run seed into `applyZoneDECommit`/spillover, and
zone `sprayDamage` / application logs are exposed on `get_zone_detail` and `get_field_status` —
probe 5 + tests.

