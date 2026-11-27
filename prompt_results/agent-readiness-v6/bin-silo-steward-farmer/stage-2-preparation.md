# Stage 2: Preparation — bin/silo steward farmer

## Stage verdict

Fully functional at the technical layer (source-verified; runtime not re-probed).

## Scope

`manage_storage action=prep_bin`; empty-bin threshold, bait boolean, owner-hour/cash gates, prep freshness, prepped/baited multipliers and Night shrink consumption.

## Evidence matrix

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `manage_storage action=prep_bin` (`tools/registry/storage.ts`) | source-verified |
| Provider schema / fallback | `structureId`, `bait`, `action` keys registered | source-verified |
| Dispatcher validation | Cash gate `BIN_PREP_COST_CENTS=2_500` (storage.ts:458) and owner-hours ≤16 (`:470`) | source-verified |
| Handler | `engine/storage-logistics.ts#binPrepSpoilageMultiplier` (276), `#binPrepFreshDaysRemaining` (322) | source-verified |
| Engine mutation | Prep record stored with day/year; constants `BIN_PREP_MULTIPLIER_PREPPED=0.6`, `BAITED=0.45`, `FRESH_DAYS=180` | source-verified |
| Scheduler / Night caller | `market-system.ts:386` multiplies the prep factor into the single shrink formula | source-verified |
| Persisted state / invariants | Prep records bounded; structure must exist | source-verified |
| Observation / alert | `get_storage_status` exposes prep freshness | source-verified |
| Ledger / NAV / scoring | One 2,500-cent posting plus 2 owner hours at prep (`storage.ts:489-534`) | source-verified |

## Positive path

Prepping and baiting an empty bin before fill reduces Night shrink by the published multipliers for 180 days.

## Negative / guard path

Insufficient cash or a full day's owner hours returns a specific rejection without mutating state.

## Exact source citations

- `src/farmbench/tools/registry/storage.ts:458-534`
- `src/farmbench/engine/storage-logistics.ts#binPrepSpoilageMultiplier`, `#BIN_PREP_COST_CENTS`, `#BIN_PREP_FRESH_DAYS`
- `src/farmbench/engine/market-system.ts:386`

## Evidence labels

**source-verified**; no runtime probe.

## Stage-specific findings

- **M-42-3 (Medium):** the empty-bin threshold (`BIN_PREP_EMPTY_FRACTION=0.02`) is enforced in the registry handler, while `binPrepSpoilageMultiplier` itself keys only on the prep record's day/year. An agent can prep a partly filled structure through another write path and still receive the multiplier for 180 days. Fix: validate occupancy in the engine helper.
