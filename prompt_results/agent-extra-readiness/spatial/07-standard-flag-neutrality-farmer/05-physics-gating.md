# Stage 5 — Physics gating

Question: does an explicit spatial override (for example `gridEnabled: false`) silently change the hash while leaving zone/cell physics running?

## What works

- **source-verified** `cellM` is honored at run creation: `facade.ts:192-195` passes
  `config.spatial.cellM` into `buildStartingState`, so a 5/10 m override changes the grid geometry (and the hash, as expected for a real physics change).
- **source-verified** the state invariants accept only `cellM ∈ {1,5,10}` and boolean flags
  (`invariants-advanced-systems.ts:408-410`).

## Gaps

- **Confirmed suspected seam.** `zonesEnabled` and `gridEnabled` are persisted and hashed in
  `runConfig` but never read to gate anything: `gridTickEnabled` (`spatial/grid-tick.ts:545-549`)
  checks only field `gridRef` + `zones`, and a grep of `src/` for both fields finds only the state
  type, the invariants and the run-config module. Setting `gridEnabled: false` therefore changes
  `stateHash` while the grid tick keeps allocating and advancing rasters; `zonesEnabled: false`
  changes the hash while zone code keeps running. Equal physics, different hash - the reverse of
  the neutrality goal, and a comparability break.

## Fix

- Either consume the flags in `gridTickEnabled`/zone paths (so they are real physics switches) or stop storing them in hashed state and derive them from `SPATIAL_DEFAULTS` at read time. Do not keep a hashed flag with no effect.
