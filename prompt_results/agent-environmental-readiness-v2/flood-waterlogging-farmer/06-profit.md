# Stage 6 - Profit

## Assessment

- Flood exposure is expensive and real: 22,000c/day unmitigated incident loss,
  asset flood damage up to the published cap through
  `src/farmbench/engine/infrastructure-assets.ts#applyFloodAssetExposure`, crop
  drowning, blocked work, and yield stress. Drainage investment pays through
  reopening and waterlogging relief - all settled in the ordinary ledger and
  NAV paths (source-verified stages 1-5).
- An agent's profitable moves are: install/maintain tile, keep the outlet free,
  respond to flood incidents within the deadline, and replant only when
  remaining-season GDD justifies it.
- No fixed-seed 365-day run was executed. The reference year is unprofitable on
  all three seeds (`docs/reference/scripted-year-baseline.json`), so it cannot
  demonstrate a flood-response edge (committed-artifact).

## Assessment of the edge

The edge is real and reachable: responding to incidents is cheaper than
ignoring them, and drainage changes settlement. The decision surface is
weakened by the dead replant alias and by the fact that the calibrated flood
duration never reaches the natural event, so the agent's "how long will this
last" planning reads the catalog's 12-tick duration rather than the calibrated
band.
