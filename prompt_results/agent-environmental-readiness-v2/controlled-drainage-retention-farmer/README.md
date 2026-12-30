# Prompt: The controlled-drainage-retention farmer

Audit report for `prompts/environmental-prompts/67-controlled-drainage-retention-farmer.md`,
re-derived from the current `src/` and `lat.md/` tree with fixed-seed (seed 1 and
seed 2) dispatcher probes on 2026-12-29.

## Verdict

**Implemented — the controlled-drainage seam is exposed, reachable, and now
executes in the documented direction.** The threshold inversion, instantaneous
wetness zeroing, frozen age coefficient, trafficability gate split, NAV
haircut, fixed blocked derate, install-design arbitrage, status/alert gaps, and
Night retention omission are fixed at their root causes and covered by targeted
tests. A controlled outlet now holds water (drains less than a free outlet above
field capacity), its effective coefficient follows the published age curve, and
every readout, work-order gate, planting gate, Night pass, and NAV path consume
the same state.

- Technical support: every prompt-cited `src/...#symbol` anchor resolves and the
  write path (`manage_water_ops` outlet/block/unblock) mutates persisted
  `FieldDrainage` state; `settleFieldWeatherAndSoil` reads the same retention
  curve and passes it to `tileDrainageForSoilWater` and `updateSoilWithFlux`.
- Downstream seams: `fieldTrafficableForWork` is the single trafficability
  authority for settlement, work-window and planting gates; outlet management
  no longer reprices the installed tile asset; install price scales with the
  chosen design coefficient; the yield waterlogging channel now uses the
  reachable pre-drain plant-available water fraction (0.85..1.0 band, no soil
  invariant weakened), so a controlled outlet's reduced relief costs yield on a
  wet storm (seed-2 day 83: 0.885 wetness; open tile clears stress, controlled
  leaves ~10% quality loss).

## Evidence classes

| Class | Meaning | Used for |
|---|---|---|
| `source-verified` | Symbol and logic read in the current tree plus matching `lat.md` docs | all stages |
| `runtime-probed` | Executed fixed-seed dispatcher/engine probes, outputs in `probes/` | stages 1–5 |

## Report contents

- [README.md](README.md) — this index
- [01-orientation.md](01-orientation.md) — outlet mode, blocked flag, coefficient, trafficability readouts
- [02-retention.md](02-retention.md) — `controlledDrainageRetention` growth and bound
- [03-physics.md](03-physics.md) — `effectiveDrainageCoefficientMmPerDay` / `tileDrainageForSoilWater` on the next tick
- [04-reopening.md](04-reopening.md) — trafficability and field-work delay
- [05-profit.md](05-profit.md) — wet-spell work-window and value cost versus an open outlet
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol fixes
- [verification.md](verification.md) — anchor, reference and probe verification

## Key probes (fixed seed)

| Probe | Seed | Purpose | Output |
|---|---|---|---|
| `probes/probe-orientation.seed1.ts` | 1 | Install tile, set/block outlet, read drainage status/risk, field status and observation | `probes/probe-orientation.seed1.out` |
| `probes/probe-retention.seed1.ts` | 1 | Retention curve/bound, wetness override, blocked vs controlled, dispatcher day-age readouts | `probes/probe-retention.seed1.out` |
| `probes/probe-physics.seed1.ts` | 1 | One-tick soil-water delta for free/controlled/blocked on a dry day and a rain day | `probes/probe-physics.seed1.out` |
| `probes/probe-reopening.seed1.ts` | 1 | Saturated-field `trafficable` vs raw-soil work-window and planting gates | `probes/probe-reopening.seed1.out` |
| `probes/probe-profit.seed2.ts` | 2 | Seed-2 wet spell (days 76–87, 57.4 mm storm) free/controlled/blocked vs NAV | `probes/probe-profit.seed2.out` |

## Stage outcomes

| Stage | Exposed | Reachable | Executed | Effective | Settled | Observable |
|---|---|---|---|---|---|---|
| 1 Orientation | yes (drainage status/risk, field status, observation) | yes | yes | partial (status omits blocked flag; coefficient frozen) | n/a | yes |
| 2 Retention | yes | yes | yes | **grows 0.35→0.60 with age but only for `controlled`; zeroed at ≥ field capacity** | n/a | yes (fraction ×100) |
| 3 Physics | yes | yes | yes | **inverted below field capacity; age growth never reaches capacity** | soil water written | partial |
| 4 Reopening | yes | yes | yes | **readout says trafficable, work/plant gates still refuse** | trafficable persists | partial |
| 5 Profit | yes | yes | yes | **no work-window or yield cost; NAV −35% for controlling** | no yield/NAV benefit | no |

## One-line findings

| # | Severity | Finding |
|---|---|---|
| 1 | High | `tileDrainageForSoilWater` lowers the drainage threshold by `retention` (`fc * (1 - retention)`), so a controlled outlet drains **more** than free below field capacity (190→186.375 vs 188.325 in one tick) |
| 2 | High | `controlledDrainageRetention` is zeroed whenever `water + precip >= fieldCapacity`, so the age-growing retention never fires in the wet events that matter; combined with the frozen coefficient it never reaches physics |
| 3 | High | `effectiveDrainageCoefficientMmPerDay` is always called without `currentDay`, so the controlled-outlet factor is frozen at age 0 (0.65 × design = 7.8 mm/day) while `retentionPct` grows to 60%; field status, drainage status/risk, observation and NAV all disagree with the retention readout |
| 4 | High | Trafficability gates disagree: `field.trafficable` is true via `tileReopensField`, but the work-window order gate uses raw `isTrafficable(field.soil)` and the planting gate re-checks `soilTrafficabilityReason` → `FIELD_NOT_TRAFFICABLE` |
| 5 | High | Outlet management is NAV-negative: `fieldTileValueCents` prices installed tile by `effectiveDrainageCoefficientMmPerDay / design`, so `controlled` cuts tile NAV 35% and `blocked` 75% with no realised benefit |
| 6 | Medium | A blocked outlet uses a fixed 0.25 derate rather than a state-derived throttle; `controlledDrainageRetention` ignores `outletBlocked`, so "retention grows with days blocked" is not implemented |
| 7 | Medium | `install_tile` accepts a caller `drainageCoefficientMmPerDay` up to 50 mm/day (default design 12) at the same per-acre cost, a 4.17× physics upgrade for free |
| 8 | Medium | `manage_water_ops status.outlets` omits `outletBlocked` and drops a blocked-only field entirely (filters on `outletControl !== undefined`) |
| 9 | Medium | The waterlogging yield channel is unreachable on shipped soils: `updateSoilWithFlux` caps stored water at field capacity (WFPS ≈ 0.50 on loam) while `WATERLOGGING_ONSET_WFPS` = 0.55; only a single-day pre-drain rain term can cross it, and seed 1 never does |
| 10 | Low | No observation alert or readout prompts an agent to unblock a blocked outlet or review controlled retention (only the blowout alert exists) |
| 11 | Low | `drainageTrafficabilityGain` is derived from the frozen effective coefficient and the Night drainage pass omits the retention factor, so the persisted gain never reflects the retention curve |

## Method

- Read the required docs only: `README.md`, `lat.md/land-water.md` (`Drainage`,
  `Water operations`), `lat.md/weather.md` (`Per-field weather and soil
  settlement`, `Work windows`), `lat.md/crops.md` (`Soil`). No `plans/`,
  `deferred/`, `lat.md/tests/**` or `.cache` content was read.
- Verified every prompt-cited `src/...#symbol` anchor and every cited `lat.md`
  heading ([verification.md](verification.md)).
- Ran fixed-seed dispatcher probes (seed 1 for stages 1–4, seed 2 for the wet
  spell in stage 5) and stored their JSON output under `probes/`.
- No source file, catalog, config, test or `lat.md` file was modified.
