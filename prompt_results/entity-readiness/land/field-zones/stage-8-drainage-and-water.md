# Stage 8 — Drainage and water interaction

## Verdict

**Partially functional.** Tile installation, drainage coefficients, waterlogging relief,
trafficability gain, blowout risk/repair and the Night drainage pass are live. Drainage is a
field-level property, so it changes `field.soil` water and `field.trafficable` but does not
advance the persisted `zoneSoils` water state.

## Evidence matrix

| Claim | Source symbol | Evidence class | Detail |
|---|---|---|---|
| Default tile design | `tile-drainage.ts#DEFAULT_TILE_SYSTEM` | source-verified | 15 m spacing, 1.1 m depth, 12 mm/day, 95,000 c/ac |
| Tile installation | `tile-drainage.ts#installTile` | source-verified | called by `install_tile` (`field-work.ts:1422`); validates design bounds |
| Drainage water removal | `tile-drainage.ts#tileDrainageForSoilWater` | source-verified | `agronomy-field-weather.ts:306` |
| Waterlogging relief | `tile-drainage.ts#drainedWaterloggingFactor` | source-verified | WFPS 0.55..0.8 band; used in `agronomy.ts:1858` |
| Trafficability gain | `tile-drainage.ts#drainageTrafficabilityGain` | source-verified | capped at 0.25; consumed internally by drainage/trafficability readers |
| Blowout probability / outcome | `tile-drainage.ts#tileBlowoutProbability`, `#applyTileBlowout` | source-verified | `agronomy-field-weather.ts:103/199`; once-per-year cooldown via `tileBlowoutCooldownActive` |
| Blowout repair | `tile-drainage.ts#repairTileBlowout` | source-verified | `crop-interventions.ts:189`, `registry/infrastructure.ts:1193` (`repair_tile`) |
| Outlet control | `tile-drainage.ts#setOutletBlocked` | source-verified | reached through `manage_water_ops` block/unblock |
| Night drainage pass | `tile-drainage.ts#drainageNightEffects` | source-verified | called from `automation.ts:363` |
| Zone water state | `field.zoneSoils` vs `field.soil` | source-verified | drainage modifies `field.soil` only; `zoneSoils` is untouched by daily flux |
| Drainage status readout | `registry/infrastructure.ts#get_drainage_status` | source-verified | reads condition, effective capacity and blowout odds |

## End-to-end trace

- **Public tools / actions / schemas** — `install_tile`, `repair_tile`,
  `get_drainage_status`, `manage_water_ops` (`block_outlet`/`unblock_outlet`). Arguments are
  field ids plus design overrides; designs are validated against `TILE_DESIGN_BOUNDS`.
- **Registration and availability predicate** — `install_tile` in `field-work.ts`; `repair_tile`
  and `get_drainage_status` in `registry/infrastructure.ts#infrastructureToolEntries`;
  `manage_water_ops` in `registry/water-operations.ts`; all phase `*`, no domain prerequisite.
- **Handler** — `install_tile` charges the per-acre install cost and sets `field.drainage`;
  `repair_tile` calls `repairTileBlowout` and posts the repair cost; `manage_water_ops` calls
  `setOutletBlocked`.
- **Engine mutation** — the agronomy tick reads `tileDrainageForSoilWater` for the field water
  flux, applies `drainedWaterloggingFactor` to yield and `tileReopensField` to trafficability;
  blowouts stamp `lastBlowoutYearIndex`.
- **Scheduler / Night caller** — `automation.ts#runNightAutomations` → `advanceDrainageNight`
  calls `drainageNightEffects`.
- **Persisted state and invariants** — `field.drainage` (`FieldDrainage`), with
  `invariants-extra.ts` checking unit bounds and the 0.25 trafficability-gain cap.
- **Observation / alert** — `get_drainage_status` and the field observation publish tile
  condition, effective drainage and blowout detail; blowouts are visible as a persisted record.
- **Ledger / NAV settlement** — installation and repair post cash; drainage influences yield and
  the field-level soil water state, but not a dedicated NAV bucket.

## Gate assessment

| Gate | Result |
|---|---|
| Exposed | pass |
| Reachable | pass |
| Executed | pass |
| Effective | partial — field-level drainage only; zones are not drained individually |
| Observable | pass (blowout/outlet visible and repairable) |
| Settled / durable | pass |
| Repeatable / economical | not re-probed |

## Findings

- **F-04** (Medium) — a tiled field's daily drainage applies to `field.soil`; the persisted zone
  water state is left stale until the next zone commit.

