# Tile drainage system - entity readiness

Entity: one field's tile drainage system (`DEFAULT_TILE_SYSTEM`: 15 m spacing, 1.1 m
depth, 12 mm/day coefficient, 95,000 c/acre) as physical, decaying state - installation,
daily drainage, waterlogging relief, trafficability, condition decay, blowout/blocked
outlet penalties, 8%-of-install repair, annual maintenance and Night effects on field
water. Distinct from the tiling contractor and from a ditch asset.

## Overall verdict: **Partially functional**

The tile grid is real per-field state and the whole chain (install -> drain ->
waterlogging/trafficability -> decay -> blowout -> repair -> maintenance -> Night) is
wired in current source. The partial verdict comes from agent-facing drift in the
observability/recovery surface, not from a dead core loop.

- **Technical support:** supported. `install_tile` writes the grid once and posts
  95,000 c/acre; `effectiveDrainageCoefficientMmPerDay` applies condition x blowout(0.15)
  x outlet(0.25) x control x asset service; `drainageNightEffects` runs at Night;
  maintenance posts annually; `repair_tile` restores the run at 8% of install.
- **Economic result:** not established. The install/repair/maintenance costs are
  source-verified; the yield recovered from waterlogging relief is not measured (no
  runtime run authorized).

## Files
- [stage-01-03-identity-install-feasibility.md](stage-01-03-identity-install-feasibility.md)
- [stage-04-06-waterlogging-yield.md](stage-04-06-waterlogging-yield.md)
- [stage-07-blowout-repair-waterway.md](stage-07-blowout-repair-waterway.md)
- [stage-08-10-setbacks-interaction-observation.md](stage-08-10-setbacks-interaction-observation.md)
- [stage-11-12-ledger-profit-repeatability.md](stage-11-12-ledger-profit-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

Fixed evidence setup: seed 42, current ruleset, opening scenario "standard diversified
farm", horizon 365 days. Runtime **not re-probed**.

## Enhancement pass

- Verdict: `Partially functional -> Partially functional` (unchanged).
- Counts: 3 confirmed / 1 corrected / 0 invalidated / 1 new (NEW-01, Low: `get_drainage_status` hides untilled fields and its `tileInstalled:false` branch is unreachable).
- TD-B was corrected: the livestock stock-water tool `manage_water` now lives at `tools/livestock/livestock.ts:180` (was cited as `:142`). TD-C, TD-A and TD-D reproduce unchanged.
- Runtime not re-probed. Details in [verification.md](verification.md).
