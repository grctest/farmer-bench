# Stage 5 — Water and infrastructure

The water/infrastructure tools should trace rights volume/flow, pumping energy, drainage/trafficability, failed assets, burst gates, deterministic repair costs and Night failures with actionable recovery.

Verdict: **Fully functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `buy_water_right` (`src/farmbench/tools/registry/water.ts:246`), `install_tile` (`field-work.ts:1357`), plus status/repair/winterisation tools in `water.ts`/`field-work.ts`. | source-verified |
| Engine-owned | `acquireWaterRight` (`src/farmbench/engine/water-rights.ts:222`), `checkIrrigationFeasibility` (`:640`), `winterisationStatus` (`:959`), `burstPipeOutcome` (`:991`), `installTile` (`tile-drainage.ts:161`), `repairTileBlowout` (`:591`). | source-verified |
| Night failures | `advanceInfrastructureNight` (`infrastructure-assets.ts:3093`), `advancePowerNight` (`power-system.ts:342`). | source-verified |
| Physical gate | `infrastructureBlocksField` (`infrastructure-assets.ts:1216`). | source-verified |
| Observable/recoverable | Repair tools and failed-asset status; deterministic repair cost from engine. | source-verified |

## Trace

- Engine mutation: water rights, drainage state, infrastructure asset condition.
- Scheduler/Night: power and infrastructure Night systems.
- Persisted state/invariants: rights volume/flow, asset ids, condition.
- Ledger/NAV: purchase and repair costs; asset value in NAV.
- Source symbols: `water-rights.ts#acquireWaterRight`, `tile-drainage.ts#installTile`, `infrastructure-assets.ts#advanceInfrastructureNight`.
- Evidence class: source-verified.
